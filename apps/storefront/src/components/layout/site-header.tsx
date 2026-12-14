import { nativeLanguageName } from '@shopvirge-ce/core';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { routes } from '@/lib/routes';
import { getCategories, imageUrl, type LocaleContext } from '@/lib/shop';

import { CartButton } from './cart-button';
import { LanguageSwitcher } from './language-switcher';
import { MobileNav } from './mobile-nav';
import { NavLink } from './nav-link';
import { SearchBox } from './search-box';
import { ThemeToggle } from './theme-toggle';

export async function SiteHeader({ ctx }: { ctx: LocaleContext }) {
  const { settings, locale, slot } = ctx;
  const [t, tc, tCat] = await Promise.all([
    getTranslations('nav'),
    getTranslations('common'),
    getTranslations('catalog'),
  ]);
  const categories = settings.toggles.showNavCategories
    ? (await getCategories(slot)).slice(0, 5)
    : [];
  const links = [
    { href: routes.home(locale), label: t('home') },
    { href: routes.products(locale), label: t('products') },
    ...categories.map((c) => ({ href: routes.category(locale, c), label: c.name })),
  ];
  return (
    <header className="bg-background/90 supports-[backdrop-filter]:bg-background/70 sticky top-0 z-40 border-b backdrop-blur">
      <a
        href="#main"
        className="focus:bg-background sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded focus:p-2"
      >
        {t('skipToContent')}
      </a>
      <div className="container mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
        <MobileNav label={t('menu')} links={links} />
        <Link href={routes.home(locale)} className="flex shrink-0 items-center gap-2 font-semibold">
          {settings.logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- logo host is deployment specific
            <img
              src={imageUrl(settings.logo, { height: 64 })}
              alt={settings.name}
              className="h-8 w-auto"
            />
          ) : null}
          {settings.toggles.showShopName || !settings.logo ? <span>{settings.name}</span> : null}
        </Link>
        <nav aria-label={t('menu')} className="ms-4 hidden items-center gap-5 md:flex">
          {links.map((l, i) => (
            <NavLink key={l.href} href={l.href} exact={i === 0}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="ms-auto hidden w-64 sm:block">
          <Suspense>
            <SearchBox
              action={routes.products(locale)}
              placeholder={tCat('searchPlaceholder')}
              label={tc('search')}
            />
          </Suspense>
        </div>
        <div className="ms-auto flex items-center gap-1 sm:ms-0">
          <Suspense>
            <LanguageSwitcher
              current={locale}
              label={tc('language')}
              languages={settings.languages.map((l) => ({
                locale: l.locale,
                label: nativeLanguageName(l.locale),
              }))}
            />
          </Suspense>
          <ThemeToggle label={tc('theme')} />
          <CartButton href={routes.cart(locale)} label={t('cart')} />
        </div>
      </div>
      <div className="px-4 pb-3 sm:hidden">
        <Suspense>
          <SearchBox
            action={routes.products(locale)}
            placeholder={tCat('searchPlaceholder')}
            label={tc('search')}
          />
        </Suspense>
      </div>
    </header>
  );
}
