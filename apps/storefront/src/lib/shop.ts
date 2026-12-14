import 'server-only';

import {
  createImageUrlResolver,
  createStorefrontApi,
  findByHandle,
  resolveProductHandle,
  slotForLocale,
  type CatalogCategory,
  type CatalogProduct,
  type ImageUrlResolver,
  type LanguageSlot,
  type ShopLanguage,
  type ShopSettings,
  type StorefrontApi,
} from '@shopvirge-ce/core';
import { unstable_cache } from 'next/cache';
import { notFound } from 'next/navigation';
import { cache } from 'react';

import { PHASE_PRODUCTION_BUILD } from 'next/constants';

import { CACHE_TAGS } from './cache-tags';
import { env } from './env';

/** Uncached API facade; use for mutations and per-user reads (cart, orders). */
export const storefrontApi = (): StorefrontApi =>
  createStorefrontApi({ baseUrl: env.apiUrl, shopId: env.shopId });

const revalidate = () => env.revalidateSeconds;

/** Shop settings (config), cached across requests and revalidated by tag. */
export const getSettings = cache((): Promise<ShopSettings> =>
  unstable_cache(() => storefrontApi().settings(), ['settings', env.shopId], {
    tags: [CACHE_TAGS.settings],
    revalidate: revalidate(),
  })(),
);

export const getCategories = cache((slot: LanguageSlot): Promise<CatalogCategory[]> =>
  unstable_cache(() => storefrontApi().categories(slot), ['categories', env.shopId, slot], {
    tags: [CACHE_TAGS.categories, CACHE_TAGS.catalog],
    revalidate: revalidate(),
  })(),
);

export const getCatalog = cache(async (slot: LanguageSlot): Promise<CatalogProduct[]> => {
  const { toggles } = await getSettings();
  const forceUniqueProductNames = toggles.forceUniqueProductNames;
  // Handles depend on the settings toggle: key on it, and expire with settings too.
  return unstable_cache(
    () => storefrontApi().catalog(slot, { forceUniqueProductNames }),
    ['catalog', env.shopId, slot, forceUniqueProductNames ? 'unique' : 'id'],
    { tags: [CACHE_TAGS.catalog, CACHE_TAGS.settings], revalidate: revalidate() },
  )();
});

export const getFacets = cache((categoryId: string, slot: LanguageSlot) =>
  unstable_cache(
    () => storefrontApi().facets(categoryId, { slot }),
    ['facets', env.shopId, categoryId, slot],
    { tags: [CACHE_TAGS.catalog], revalidate: revalidate() },
  )(),
);

export interface LocaleContext {
  settings: ShopSettings;
  locale: string;
  slot: LanguageSlot;
  language: ShopLanguage;
}

/** Validates the `[locale]` route segment against the shop's enabled languages, or renders 404. */
export const getLocaleContext = cache(async (locale: string): Promise<LocaleContext> => {
  const settings = await getSettings();
  const slot = slotForLocale(settings.languages, locale);
  const language = settings.languages.find((l) => l.locale === locale);
  if (!slot || !language) notFound();
  return { settings, locale, slot, language };
});

/**
 * Locales for generateStaticParams.
 *
 * Always [] during `next build`: the image must build without a backend (Docker), and a partly warm
 * data cache would prerender pages whose other data is unavailable. Pages render on first request
 * and are then cached (ISR). Returns [] as well when the backend is unreachable.
 */
export async function staticLocales(): Promise<{ locale: string }[]> {
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return [];
  try {
    return (await getSettings()).languages.map((l) => ({ locale: l.locale }));
  } catch {
    return [];
  }
}

let resolver: ImageUrlResolver | null = null;
export const imageUrl: ImageUrlResolver = (key, transform) => {
  resolver ??= createImageUrlResolver(env.image);
  return resolver(key, transform);
};

/**
 * Fetches an image on the server and returns it as a data URL (for generated OG images).
 * Uses IMAGE_INTERNAL_BASE_URL when the public image host is not reachable from the server.
 */
export async function imageDataUrl(key: string): Promise<string | null> {
  const internal = env.imageInternalBaseUrl;
  const url =
    internal && env.image.mode === 'direct'
      ? createImageUrlResolver({ mode: 'direct', baseUrl: internal })(key)
      : imageUrl(key, { width: 630, height: 630 });
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const type = res.headers.get('content-type') ?? 'image/jpeg';
    if (type.includes('webp')) return null; // not supported by the OG renderer
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
  } catch {
    return null;
  }
}

export async function findProduct(
  slot: LanguageSlot,
  handle: string,
): Promise<CatalogProduct | null> {
  const decoded = decodeURIComponent(handle);
  const local = await getCatalog(slot);
  const direct = findByHandle(local, decoded);
  if (direct) return direct;
  // A handle from another language (e.g. after the language switcher): map it by product id.
  // The product page then redirects to the localized URL.
  const { languages } = await getSettings();
  const others = await Promise.all(
    languages.filter((l) => l.slot !== slot).map((l) => getCatalog(l.slot)),
  );
  return resolveProductHandle(local, others, decoded)?.product ?? null;
}
