/**
 * Storefront cache tags affected by a back-office change (BF-32). Kept in sync with
 * apps/storefront/src/lib/cache-tags.ts.
 */
export type StorefrontCacheTag = 'settings' | 'catalog' | 'categories';

/**
 * Maps a mutating backend request (method + path relative to the API root) to the storefront
 * cache tags it invalidates. Returns [] when the storefront is not affected.
 */
export function tagsForMutation(method: string, path: string): StorefrontCacheTag[] {
  if (method === 'GET' || method === 'HEAD') return [];
  const p = `/${path.replace(/^\/+/, '')}`;
  if (p.startsWith('/shops/config/')) return ['settings'];
  // Stock changes when orders are completed or cancelled.
  if (p.startsWith('/orders')) return ['catalog'];
  if (/^\/shops\/[^/]+\/(api-keys|images)(\/|$)/.test(p)) return [];
  if (/^\/shops\/[^/]+\/categories(\/|$)/.test(p)) return ['categories', 'catalog'];
  if (/^\/shops\/[^/]+\//.test(p)) return ['catalog', 'categories'];
  return [];
}
