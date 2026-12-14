import type { NextRequest } from 'next/server';

import { handlers } from '@/auth';

export const POST = handlers.POST;

/** Same as Auth.js' handler, except that the access token is removed from the session payload. */
export async function GET(req: NextRequest) {
  const res = await handlers.GET(req);
  if (
    !req.nextUrl.pathname.endsWith('/session') ||
    !res.headers.get('content-type')?.includes('json')
  )
    return res;
  const session = (await res.json()) as Record<string, unknown> | null;
  if (session) delete session.accessToken;
  const headers = new Headers(res.headers);
  headers.delete('content-length');
  return new Response(JSON.stringify(session), { status: res.status, headers });
}
