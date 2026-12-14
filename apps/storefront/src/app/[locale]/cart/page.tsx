import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { CartView } from '@/components/cart/cart-view';
import { routes } from '@/lib/routes';
import { alternates, pageMetadata } from '@/lib/seo';
import { getLocaleContext } from '@/lib/shop';

export async function generateMetadata({ params }: PageProps<'/[locale]/cart'>): Promise<Metadata> {
  const { locale } = await params;
  const { settings } = await getLocaleContext(locale);
  const t = await getTranslations({ locale, namespace: 'cart' });
  return pageMetadata({
    settings,
    locale,
    title: t('title'),
    path: routes.cart(locale),
    alternates: alternates(settings.languages, locale, (l) => routes.cart(l)),
    noindex: true,
  });
}

export default async function CartPage({ params }: PageProps<'/[locale]/cart'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [{ settings }, t] = await Promise.all([getLocaleContext(locale), getTranslations('cart')]);
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
      <CartView locale={locale} shipping={settings.shipping} />
    </div>
  );
}
