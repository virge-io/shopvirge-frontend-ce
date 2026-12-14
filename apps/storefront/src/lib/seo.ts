import 'server-only';

import type { ShopLanguage, ShopSettings } from '@shopvirge-ce/core';
import type { Metadata } from 'next';

import { env } from './env';

export const absoluteUrl = (path: string) =>
  `${env.siteUrl}${path.startsWith('/') ? path : `/${path}`}`;

const OG_LOCALE_REGION: Record<string, string> = {
  en: 'en_US',
  nl: 'nl_NL',
  de: 'de_DE',
  fr: 'fr_FR',
  es: 'es_ES',
};
export const ogLocale = (locale: string) =>
  OG_LOCALE_REGION[locale] ?? `${locale}_${locale.toUpperCase()}`;

/**
 * Canonical + hreflang alternates (SF-24, SF-27). `pathFor` returns the path of the same page in
 * another language, or `null` when that page does not exist there (e.g. missing translation).
 */
export function alternates(
  languages: readonly ShopLanguage[],
  current: string,
  pathFor: (locale: string) => string | null,
): Metadata['alternates'] {
  const entries: Record<string, string> = {};
  for (const { locale } of languages) {
    const path = pathFor(locale);
    if (path) entries[locale] = absoluteUrl(path);
  }
  const defaultLocale = languages[0]?.locale;
  if (defaultLocale && entries[defaultLocale]) entries['x-default'] = entries[defaultLocale];
  return { canonical: absoluteUrl(pathFor(current) ?? `/${current}`), languages: entries };
}

interface PageMetaInput {
  settings: ShopSettings;
  locale: string;
  title: string;
  description?: string;
  path: string;
  alternates: Metadata['alternates'];
  images?: string[];
  type?: 'website' | 'article';
  noindex?: boolean;
}

/** Title, description, OpenGraph and Twitter metadata for a page (SF-24, SF-28). */
export function pageMetadata(input: PageMetaInput): Metadata {
  const { settings, locale, title, path } = input;
  const description = (input.description || settings.name)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);
  return {
    title,
    description,
    alternates: input.alternates,
    openGraph: {
      type: input.type ?? 'website',
      siteName: settings.name,
      title,
      description,
      url: absoluteUrl(path),
      locale: ogLocale(locale),
      alternateLocale: settings.languages
        .filter((l) => l.locale !== locale)
        .map((l) => ogLocale(l.locale)),
      ...(input.images?.length ? { images: input.images } : {}),
    },
    twitter: {
      card: input.images?.length ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(settings.contact.socials.twitter
        ? { site: `@${settings.contact.socials.twitter.replace(/^.*\//, '').replace(/^@/, '')}` }
        : {}),
      ...(input.images?.length ? { images: input.images } : {}),
    },
    ...(input.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
