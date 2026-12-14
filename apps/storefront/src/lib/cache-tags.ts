/** Cache tags used for on-demand revalidation (BF-32). Keep in sync with docs/architecture/caching.md. */
export const CACHE_TAGS = {
  settings: 'settings',
  catalog: 'catalog',
  categories: 'categories',
} as const;
export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];
export const ALL_CACHE_TAGS: CacheTag[] = Object.values(CACHE_TAGS);
