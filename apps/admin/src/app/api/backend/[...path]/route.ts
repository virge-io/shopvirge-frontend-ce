/**
 * Same-origin proxy from the browser to the ShopVirge backend (backend-for-frontend).
 *
 * - Adds the signed-in user's Cognito access token; the token never reaches browser JavaScript.
 * - Only forwards routes of this shop (see proxy-policy.ts); the backend authorizes again.
 * - Refuses cross-site mutations (Origin check) since authentication is cookie based.
 * - After a successful mutation, asks the storefront to revalidate the affected cache tags (BF-32).
 */
import type { NextRequest } from 'next/server';

import { auth } from '@/auth';
import { env } from '@/lib/env';
import { isAllowedBackendPath } from '@/lib/proxy-policy';
import { tagsForMutation } from '@/lib/revalidate';
import { revalidateStorefront } from '@/lib/storefront';

export const dynamic = 'force-dynamic';

const FORWARDED_REQUEST_HEADERS = ['content-type', 'accept'];
const FORWARDED_RESPONSE_HEADERS = ['content-type', 'content-range'];
const json = (status: number, detail: string) => Response.json({ detail }, { status });

function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return req.headers.get('sec-fetch-site') !== 'cross-site';
  return (
    origin === req.nextUrl.origin ||
    origin === new URL(process.env.AUTH_URL ?? req.nextUrl.origin).origin
  );
}

async function forward(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.map(encodeURIComponent).join('/');
  const method = req.method.toUpperCase();
  if (!isAllowedBackendPath(path, env.shopId))
    return json(403, 'This route is not available in the back-office.');
  if (method !== 'GET' && method !== 'HEAD' && !isSameOrigin(req))
    return json(403, 'Cross-site request refused.');

  const session = await auth();
  if (!session?.accessToken || session.error)
    return json(401, 'Your session has expired. Please sign in again.');

  const headers = new Headers({ authorization: `Bearer ${session.accessToken}` });
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }
  // Keep the trailing slash: FastAPI distinguishes /products and /products/.
  const trailing = req.nextUrl.pathname.endsWith('/') ? '/' : '';
  const target = `${env.apiUrl}/${path}${trailing}${req.nextUrl.search}`;

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method,
      headers,
      body: method === 'GET' || method === 'HEAD' ? undefined : await req.arrayBuffer(),
      redirect: 'manual',
      cache: 'no-store',
    });
  } catch (err) {
    console.error('[backend proxy] backend unreachable', err);
    return json(502, 'The ShopVirge backend is not reachable.');
  }

  if (upstream.ok) {
    const tags = tagsForMutation(method, path);
    if (tags.length) await revalidateStorefront(tags);
  }

  const responseHeaders = new Headers({ 'cache-control': 'no-store' });
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
