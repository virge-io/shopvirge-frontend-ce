import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { CatalogView } from '@/components/catalog/catalog-view';
import { routes } from '@/lib/routes';
import { loadCatalogSearchParams } from '@/lib/search-params';
import { alternates, pageMetadata } from '@/lib/seo';
import { getLocaleContext } from '@/lib/shop';

// Search, filters, sort and page come from the URL; the catalogue data itself stays cached (unstable_cache).
export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<'/[locale]/products'>): Promise<Metadata> {
  const { locale } = await params;
  const { q, tag, attr, page } = await loadCatalogSearchParams(searchParams);
  const { settings } = await getLocaleContext(locale);
  const t = await getTranslations({ locale, namespace: 'catalog' });
  // Filtered/search views are not indexed; the canonical points at the unfiltered overview.
  const filtered = Boolean(q || tag.length || attr.length);
  return pageMetadata({
    settings,
    locale,
    title: page > 1 ? `${t('title')} · ${t('page', { page, pageCount: page })}` : t('title'),
    path: routes.products(locale),
    alternates: alternates(settings.languages, locale, (l) => routes.products(l)),
    noindex: filtered,
  });
}

export default async function ProductsPage({
  params,
  searchParams,
}: PageProps<'/[locale]/products'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [ctx, state, t] = await Promise.all([
    getLocaleContext(locale),
    loadCatalogSearchParams(searchParams),
    getTranslations('catalog'),
  ]);
  return (
    <CatalogView ctx={ctx} state={state} basePath={routes.products(locale)} title={t('title')} />
  );
}
