import { ShopApiError } from '@shopvirge-ce/core';
import { Alert, AlertDescription } from '@shopvirge-ce/ui/components/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@shopvirge-ce/ui/components/card';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { OrderSummary } from '@/components/checkout/order-summary';
import { PaymentForm } from '@/components/checkout/payment-form';
import { routes } from '@/lib/routes';
import { absoluteUrl } from '@/lib/seo';
import { getLocaleContext, storefrontApi } from '@/lib/shop';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function CheckoutPage({ params }: PageProps<'/[locale]/checkout/[orderId]'>) {
  const { locale, orderId } = await params;
  setRequestLocale(locale);
  const [{ settings }, t] = await Promise.all([
    getLocaleContext(locale),
    getTranslations('checkout'),
  ]);
  const order = await storefrontApi()
    .order(orderId)
    .catch((err: unknown) => {
      if (err instanceof ShopApiError && (err.isNotFound || err.status === 422)) notFound();
      throw err;
    });
  if (order.status !== 'pending') redirect(routes.order(locale, orderId));

  return (
    <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-[1fr_320px]">
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>{t('title')}</h1>
          </CardTitle>
          {order.number ? (
            <p className="text-muted-foreground text-sm">
              {t('orderNumber', { number: order.number })}
            </p>
          ) : null}
        </CardHeader>
        <CardContent>
          {settings.stripePublicKey ? (
            <PaymentForm
              publishableKey={settings.stripePublicKey}
              amount={order.total ?? 0}
              locale={locale}
              orderId={order.id}
              returnUrl={absoluteUrl(routes.order(locale, order.id))}
              cartUrl={routes.cart(locale)}
            />
          ) : (
            <Alert>
              <AlertDescription>{t('notConfigured')}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="text-base">
            <h2>{t('summary')}</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <OrderSummary order={order} locale={locale} />
        </CardContent>
      </Card>
    </div>
  );
}
