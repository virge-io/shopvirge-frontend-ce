import 'server-only';

import { env } from './env';
import type { StorefrontCacheTag } from './revalidate';

/** Asks the storefront to drop cached pages for the given tags. Failures are logged, never thrown. */
export async function revalidateStorefront(tags: StorefrontCacheTag[]): Promise<void> {
  const secret = env.revalidateSecret;
  if (!secret || !tags.length) return;
  try {
    const res = await fetch(`${env.storefrontInternalUrl}/api/revalidate`, {
      method: 'POST',
      headers: { authorization: `Bearer ${secret}`, 'content-type': 'application/json' },
      body: JSON.stringify({ tags }),
      signal: AbortSignal.timeout(3000),
      cache: 'no-store',
    });
    if (!res.ok) console.warn(`[revalidate] storefront answered ${res.status}`);
  } catch (err) {
    console.warn('[revalidate] storefront not reachable', err instanceof Error ? err.message : err);
  }
}
