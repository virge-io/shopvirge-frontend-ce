import type { LanguageSlot } from '@shopvirge-ce/core';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';

import { CatalogView } from '@/components/catalog/catalog-view';
import { JsonLd } from '@/components/json-ld';
import { routes } from '@/lib/routes';
import { loadCatalogSearchParams } from '@/lib/search-params';
import { absoluteUrl, alternates, pageMetadata } from '@/lib/seo';
import { getCategories, getLocaleContext, imageUrl, getSettings } from '@/lib/shop';

/** Finds a category by slug in the current language, or by its slug in another language (for redirects). */
async function resolveCategory(slot: LanguageSlot, slug: string) {
  const local = await getCategories(slot);
  const direct = local.find((c) => c.slug === slug);
  if (direct) return { category: direct, redirect: false };
  const { languages } = await getSettings();
  for (const lang of languages) {
    const other = (await getCategories(lang.slot)).find((c) => c.slug === slug);
    if (other) {
      const match = local.find((c) => c.id === other.id);
      if (match) return { category: match, redirect: true };
    }
  }
  return null;
}

async function localizedSlug(slot: LanguageSlot, id: string) {
  return (await getCategories(slot)).find((c) => c.id === id)?.slug ?? null;
}

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/c/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params;
  const { settings, slot } = await getLocaleContext(locale);
  const found = await resolveCategory(slot, slug);
  if (!found) return {};
  const { category } = found;
  const slugs = Object.fromEntries(
    await Promise.all(
      settings.languages.map(
        async (l) => [l.locale, await localizedSlug(l.slot, category.id)] as const,
      ),
    ),
  );
  return pageMetadata({
    settings,
    locale,
    title: category.name,
    description: category.description,
    path: routes.category(locale, category),
    alternates: alternates(settings.languages, locale, (l) =>
      slugs[l] ? routes.category(l, { slug: slugs[l] }) : null,
    ),
    images: category.image ? [imageUrl(category.image, { width: 1200, height: 630 })] : [],
  });
}

export default async function CategoryPage({
  params,
  searchParams,
}: PageProps<'/[locale]/c/[slug]'>) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [ctx, state] = await Promise.all([
    getLocaleContext(locale),
    loadCatalogSearchParams(searchParams),
  ]);
  const found = await resolveCategory(ctx.slot, slug);
  if (!found) notFound();
  if (found.redirect) permanentRedirect(routes.category(locale, found.category));
  const { category } = found;
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: ctx.settings.name,
              item: absoluteUrl(routes.home(locale)),
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: category.name,
              item: absoluteUrl(routes.category(locale, category)),
            },
          ],
        }}
      />
      <CatalogView
        ctx={ctx}
        state={{ ...state, category: [] }}
        basePath={routes.category(locale, category)}
        fixedCategory={category}
        title={category.name}
      />
    </>
  );
}
