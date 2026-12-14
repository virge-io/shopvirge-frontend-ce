import type { MetadataRoute } from 'next';

import { INFO_PAGES, routes } from '@/lib/routes';
import { absoluteUrl } from '@/lib/seo';
import { getCatalog, getCategories, getSettings } from '@/lib/shop';

// Rendered per request; the underlying data is cached (unstable_cache) and revalidated by tag.
export const dynamic = 'force-dynamic';

/** All public pages in all languages, with hreflang alternates and lastmod (SF-26). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const settings = await getSettings();
  const { languages } = settings;
  const perLang = await Promise.all(
    languages.map(async (l) => ({
      lang: l,
      catalog: await getCatalog(l.slot),
      categories: await getCategories(l.slot),
    })),
  );
  const entries: MetadataRoute.Sitemap = [];
  const add = (
    pathFor: (locale: string) => string | null,
    extra: Omit<MetadataRoute.Sitemap[number], 'url'> = {},
  ) => {
    const urls = Object.fromEntries(
      languages.map((l) => [l.locale, pathFor(l.locale)]).filter(([, p]) => p) as [
        string,
        string,
      ][],
    );
    for (const [locale, path] of Object.entries(urls)) {
      entries.push({
        url: absoluteUrl(path),
        alternates: {
          languages: Object.fromEntries(Object.entries(urls).map(([l, p]) => [l, absoluteUrl(p)])),
        },
        ...extra,
      });
      void locale;
    }
  };

  add((l) => routes.home(l), { changeFrequency: 'daily', priority: 1 });
  add((l) => routes.products(l), { changeFrequency: 'daily', priority: 0.8 });
  for (const page of INFO_PAGES) {
    add(
      (l) => {
        const slot = languages.find((x) => x.locale === l)!.slot;
        const key = {
          about: 'about',
          terms: 'terms',
          privacy: 'privacyPolicy',
          returns: 'returnPolicy',
        } as const;
        const text =
          settings.staticTexts[slot]?.[key[page]] || settings.staticTexts.main?.[key[page]];
        return text?.trim() ? routes.info(l, page) : null;
      },
      { changeFrequency: 'monthly', priority: 0.3 },
    );
  }
  const main = perLang[0];
  for (const category of main?.categories ?? []) {
    add(
      (l) => {
        const c = perLang
          .find((x) => x.lang.locale === l)
          ?.categories.find((x) => x.id === category.id);
        return c ? routes.category(l, c) : null;
      },
      { changeFrequency: 'weekly', priority: 0.7 },
    );
  }
  const ids = new Set(perLang.flatMap((x) => x.catalog.map((p) => p.id)));
  for (const id of ids) {
    const lastModified =
      perLang.flatMap((x) => x.catalog).find((p) => p.id === id)?.modifiedAt ?? undefined;
    add(
      (l) => {
        const p = perLang.find((x) => x.lang.locale === l)?.catalog.find((x) => x.id === id);
        return p ? routes.product(l, p) : null;
      },
      { changeFrequency: 'weekly', priority: 0.6, ...(lastModified ? { lastModified } : {}) },
    );
  }
  return entries;
}
