import '../globals.css';

import { textDirection } from '@shopvirge-ce/i18n';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';

import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { Providers } from '@/components/providers';
import { env } from '@/lib/env';
import { getLocaleContext, staticLocales } from '@/lib/shop';

export const revalidate = 300;
export const dynamicParams = true;
export const generateStaticParams = staticLocales;

export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  const { settings } = await getLocaleContext(locale);
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: settings.name, template: `%s | ${settings.name}` },
    applicationName: settings.name,
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
};

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<'/[locale]'> & { children: ReactNode }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const ctx = await getLocaleContext(locale);
  const theme = env.theme;
  return (
    <html
      lang={locale}
      dir={textDirection(locale)}
      data-theme={theme === 'default' ? undefined : theme}
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>
          <Providers>
            <SiteHeader ctx={ctx} />
            <main id="main" className="container mx-auto w-full max-w-7xl flex-1 px-4 py-8">
              {children}
            </main>
            <SiteFooter ctx={ctx} />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
