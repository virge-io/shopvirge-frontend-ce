import { timingSafeEqual } from 'node:crypto';

import { revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';

import { ALL_CACHE_TAGS, type CacheTag } from '@/lib/cache-tags';
import { env } from '@/lib/env';

/**
 * On-demand revalidation (BF-32). The back-office calls this after saving catalogue or
 * configuration changes so the storefront shows them within seconds.
 *
 *   POST /api/revalidate
 *   Authorization: Bearer <REVALIDATE_SECRET>
 *   { "tags": ["catalog"] }        // omit to revalidate everything
 */
export async function POST(request: NextRequest) {
  const secret = env.revalidateSecret;
  const provided = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  if (
    !secret ||
    provided.length !== secret.length ||
    !timingSafeEqual(Buffer.from(provided), Buffer.from(secret))
  ) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { tags?: unknown };
  const requested = Array.isArray(body.tags)
    ? body.tags.filter((t): t is CacheTag => ALL_CACHE_TAGS.includes(t as CacheTag))
    : ALL_CACHE_TAGS;
  for (const tag of requested) revalidateTag(tag, { expire: 0 });
  return NextResponse.json({ revalidated: requested, at: new Date().toISOString() });
}
