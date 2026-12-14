import { ShopApiError } from '@shopvirge-ce/core';
import { Button } from '@shopvirge-ce/ui/components/button';
import { Card, CardContent, CardHeader, CardTitle } from '@shopvirge-ce/ui/components/card';
import { CircleCheck, CircleX, Clock } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { ClearCart } from '@/components/checkout/clear-cart';
import { OrderSummary } from '@/components/checkout/order-summary';
import { settlePayment, type PaymentOutcome } from '@/lib/payments';
import { routes } from '@/lib/routes';
import { getLocaleContext, storefrontApi } from '@/lib/shop';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function OrderPage({
  params,
  searchParams,
}: PageProps<'/[locale]/order/[orderId]'>) {
  const { locale, orderId } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const [{ settings }, t] = await Promise.all([getLocaleContext(locale), getTranslations('order')]);
  const api = storefrontApi();
  let order = await api.order(orderId).catch((err: unknown) => {
    if (err instanceof ShopApiError && (err.isNotFound || err.status === 422)) notFound();
    throw err;
  });

  let outcome: PaymentOutcome =
    order.status === 'complete'
      ? 'succeeded'
      : order.status === 'cancelled'
        ? 'failed'
        : 'processing';
  if (order.status === 'pending' && str(query.payment_intent)) {
    outcome = await settlePayment({
      orderId,
      paymentIntentId: str(query.payment_intent),
      clientSecret: str(query.payment_intent_client_secret),
      publishableKey: settings.stripePublicKey,
    });
    order = await api.order(orderId);
  }

  const view = {
    succeeded: {
      icon: CircleCheck,
      className: 'text-success',
      title: t('successTitle'),
      body: t('successDescription', {
        number: order.number ?? '',
        email: order.customerEmail ?? '',
      }),
    },
    failed: {
      icon: CircleX,
      className: 'text-destructive',
      title: t('failedTitle'),
      body: t('failedDescription'),
    },
    processing: { icon: Clock, className: 'text-warning', title: t('pendingTitle'), body: '' },
  }[outcome];
  const Icon = view.icon;

  return (
    <Card className="mx-auto max-w-xl">
      {outcome === 'succeeded' ? <ClearCart /> : null}
      <CardHeader className="items-center text-center">
        <Icon className={`size-12 ${view.className}`} aria-hidden />
        <CardTitle className="text-2xl">
          <h1>{view.title}</h1>
        </CardTitle>
        {view.body ? <p className="text-muted-foreground">{view.body}</p> : null}
      </CardHeader>
      <CardContent className="space-y-6">
        <OrderSummary order={order} locale={locale} />
        <Button asChild className="w-full">
          <Link href={outcome === 'failed' ? routes.cart(locale) : routes.home(locale)}>
            {outcome === 'failed' ? t('tryAgain') : t('backToShop')}
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
