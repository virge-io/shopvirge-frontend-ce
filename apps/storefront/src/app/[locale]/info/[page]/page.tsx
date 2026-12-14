import type { StaticTexts } from '@shopvirge-ce/core';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { Markdown } from '@/components/markdown';
import { INFO_PAGES, routes, type InfoPage } from '@/lib/routes';
import { alternates, pageMetadata } from '@/lib/seo';
import { getLocaleContext, staticLocales } from '@/lib/shop';

const FIELD: Record<InfoPage, keyof StaticTexts> = {
  about: 'about',
  terms: 'terms',
  privacy: 'privacyPolicy',
  returns: 'returnPolicy',
};
const isInfoPage = (p: string): p is InfoPage => (INFO_PAGES as readonly string[]).includes(p);

export async function generateStaticParams() {
  return (await staticLocales()).flatMap(({ locale }) =>
    INFO_PAGES.map((page) => ({ locale, page })),
  );
}

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/info/[page]'>): Promise<Metadata> {
  const { locale, page } = await params;
  if (!isInfoPage(page)) return {};
  const { settings, slot } = await getLocaleContext(locale);
  const t = await getTranslations({ locale, namespace: 'info' });
  const text = settings.staticTexts[slot]?.[FIELD[page]] ?? '';
  return pageMetadata({
    settings,
    locale,
    title: t(page),
    description: text.replace(/[#*_>\[\]()`]/g, '').slice(0, 160),
    path: routes.info(locale, page),
    alternates: alternates(settings.languages, locale, (l) => routes.info(l, page)),
    type: 'article',
  });
}

export default async function InfoPageView({ params }: PageProps<'/[locale]/info/[page]'>) {
  const { locale, page } = await params;
  if (!isInfoPage(page)) notFound();
  setRequestLocale(locale);
  const [{ settings, slot }, t] = await Promise.all([
    getLocaleContext(locale),
    getTranslations('info'),
  ]);
  const text =
    settings.staticTexts[slot]?.[FIELD[page]] || settings.staticTexts.main?.[FIELD[page]] || '';
  if (!text.trim()) notFound();
  return (
    <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-[200px_1fr]">
      <nav aria-label={t('about')} className="space-y-1 text-sm">
        {INFO_PAGES.map((p) => (
          <Link
            key={p}
            href={routes.info(locale, p)}
            aria-current={p === page ? 'page' : undefined}
            className="hover:bg-accent aria-[current=page]:bg-accent block rounded-md px-3 py-2"
          >
            {t(p)}
          </Link>
        ))}
      </nav>
      <article className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">{t(page)}</h1>
        <Markdown>{text}</Markdown>
      </article>
    </div>
  );
}
