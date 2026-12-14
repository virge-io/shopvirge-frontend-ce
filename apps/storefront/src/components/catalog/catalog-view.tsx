import {
  CATALOG_SORTS,
  queryCatalog,
  tagFacet,
  type CatalogCategory,
  type CatalogQuery,
} from '@shopvirge-ce/core';
import { Button } from '@shopvirge-ce/ui/components/button';
import { PackageSearch } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { EmptyState } from '@/components/empty-state';
import { ProductCard, ProductGrid } from '@/components/product/product-card';
import { routes } from '@/lib/routes';
import { serializeCatalogSearchParams } from '@/lib/search-params';
import { getCatalog, getCategories, getFacets, type LocaleContext } from '@/lib/shop';

import { CatalogFilters, SortSelect } from './catalog-controls';

/** At most 7 page links around the current page. */
const pageWindow = (page: number, count: number): number[] => {
  const start = Math.max(1, Math.min(page - 3, count - 6));
  return Array.from({ length: Math.min(7, count) }, (_, i) => start + i);
};

export interface CatalogState {
  q: string;
  category: string[];
  tag: string[];
  attr: string[];
  sort: NonNullable<CatalogQuery['sort']>;
  page: number;
}

/**
 * Product overview shared by /products and /c/[slug] (SF-08, SF-09, SF-14, SF-15, SF-16).
 * Filtering runs on the server against the cached catalogue, so results are crawlable HTML.
 */
export async function CatalogView({
  ctx,
  state,
  basePath,
  fixedCategory,
  title,
}: {
  ctx: LocaleContext;
  state: CatalogState;
  basePath: string;
  fixedCategory?: CatalogCategory;
  title: string;
}) {
  const { locale, slot, settings } = ctx;
  const [t, catalog, categories] = await Promise.all([
    getTranslations('catalog'),
    getCatalog(slot),
    getCategories(slot),
  ]);

  const categoryIds = fixedCategory
    ? [fixedCategory.id]
    : categories.filter((c) => state.category.includes(c.slug)).map((c) => c.id);

  const scope = queryCatalog(catalog, { categoryIds, pageSize: Number.MAX_SAFE_INTEGER }).items;
  const result = queryCatalog(catalog, {
    q: state.q,
    categoryIds,
    tags: state.tag,
    attributeOptionIds: state.attr,
    sort: state.sort,
    page: state.page,
  });

  const facetCategory =
    fixedCategory ??
    (categoryIds.length === 1 ? categories.find((c) => c.id === categoryIds[0]) : undefined);
  const facets =
    facetCategory && settings.toggles.attributesForCategories
      ? await getFacets(facetCategory.id, slot).catch(() => [])
      : [];

  const href = (page: number) =>
    `${basePath}${serializeCatalogSearchParams({ ...state, page: page === 1 ? null : page })}`;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          {state.q ? t('searchResults', { q: state.q }) : title}
        </h1>
        {fixedCategory?.description ? (
          <p className="text-muted-foreground max-w-3xl">{fixedCategory.description}</p>
        ) : null}
      </header>

      <div className="flex gap-8">
        <CatalogFilters
          categories={
            fixedCategory ? null : categories.map((c) => ({ value: c.slug, label: c.name }))
          }
          tags={tagFacet(scope)}
          facets={facets}
        />
        <div className="min-w-0 flex-1 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground text-sm" aria-live="polite">
              {t('resultCount', { count: result.total })}
            </p>
            <SortSelect sorts={CATALOG_SORTS} />
          </div>

          {result.items.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title={t('empty')}
              description={t('emptyHint')}
              action={
                <Button asChild variant="outline">
                  <Link href={routes.products(locale)}>{t('clearFilters')}</Link>
                </Button>
              }
            />
          ) : (
            <ProductGrid>
              {result.items.map((p, i) => (
                <ProductCard key={p.id} product={p} locale={locale} priority={i < 4} />
              ))}
            </ProductGrid>
          )}

          {result.pageCount > 1 ? (
            <nav
              aria-label={t('page', { page: result.page, pageCount: result.pageCount })}
              className="flex items-center justify-center gap-2 pt-4"
            >
              <Button
                asChild
                variant="outline"
                size="sm"
                aria-disabled={result.page <= 1}
                className={result.page <= 1 ? 'pointer-events-none opacity-50' : ''}
              >
                <Link href={href(Math.max(1, result.page - 1))} rel="prev">
                  {t('previous')}
                </Link>
              </Button>
              {pageWindow(result.page, result.pageCount).map((n) => (
                <Button key={n} asChild size="sm" variant={n === result.page ? 'default' : 'ghost'}>
                  <Link href={href(n)} aria-current={n === result.page ? 'page' : undefined}>
                    {n}
                  </Link>
                </Button>
              ))}
              <Button
                asChild
                variant="outline"
                size="sm"
                aria-disabled={result.page >= result.pageCount}
                className={result.page >= result.pageCount ? 'pointer-events-none opacity-50' : ''}
              >
                <Link href={href(Math.min(result.pageCount, result.page + 1))} rel="next">
                  {t('next')}
                </Link>
              </Button>
            </nav>
          ) : null}
        </div>
      </div>
    </div>
  );
}
