import type { CatalogCategory, CatalogProduct } from '@shopvirge-ce/core';

export type InfoPage = 'about' | 'terms' | 'privacy' | 'returns';
export const INFO_PAGES: readonly InfoPage[] = ['about', 'terms', 'privacy', 'returns'] as const;

/** Typed URL builders. All storefront links go through here so URL changes stay in one place. */
export const routes = {
  home: (locale: string) => `/${locale}`,
  products: (locale: string, params?: Record<string, string | string[] | number | undefined>) => {
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(params ?? {})) {
      if (v === undefined || v === '') continue;
      for (const item of Array.isArray(v) ? v : [v]) search.append(k, String(item));
    }
    const qs = search.toString();
    return `/${locale}/products${qs ? `?${qs}` : ''}`;
  },
  category: (locale: string, category: Pick<CatalogCategory, 'slug'>) =>
    `/${locale}/c/${category.slug}`,
  product: (locale: string, product: Pick<CatalogProduct, 'handle' | 'slug'>) =>
    `/${locale}/p/${encodeURIComponent(product.handle)}/${product.slug}`,
  cart: (locale: string) => `/${locale}/cart`,
  checkout: (locale: string, orderId: string) => `/${locale}/checkout/${orderId}`,
  order: (locale: string, orderId: string) => `/${locale}/order/${orderId}`,
  info: (locale: string, page: InfoPage) => `/${locale}/info/${page}`,
};
