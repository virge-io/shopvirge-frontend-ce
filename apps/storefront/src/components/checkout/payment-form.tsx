'use client';

import { formatMoney } from '@shopvirge-ce/core';
import { Alert, AlertDescription } from '@shopvirge-ce/ui/components/alert';
import { Button } from '@shopvirge-ce/ui/components/button';
import { Skeleton } from '@shopvirge-ce/ui/components/skeleton';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe, type Appearance, type Stripe } from '@stripe/stripe-js';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState, type FormEvent } from 'react';

import { cancelOrderAction, startPaymentAction } from '@/lib/actions';

const stripeCache = new Map<string, Promise<Stripe | null>>();
const getStripe = (key: string) => {
  if (!stripeCache.has(key)) stripeCache.set(key, loadStripe(key));
  return stripeCache.get(key)!;
};

/**
 * confirmPayment errors the customer can fix on this page (incomplete input) or that are
 * transient. The order stays pending and the form stays usable. Any other error is terminal.
 */
const RETRYABLE_ERRORS = new Set(['validation_error', 'api_connection_error', 'rate_limit_error']);

/** Reads the theme tokens so the Stripe form matches the storefront theme. */
function useStripeAppearance(): Appearance {
  const { resolvedTheme } = useTheme();
  return useMemo(() => {
    if (typeof window === 'undefined') return { theme: 'stripe' };
    const css = getComputedStyle(document.documentElement);
    const v = (name: string) => css.getPropertyValue(name).trim();
    return {
      theme: resolvedTheme === 'dark' ? 'night' : 'stripe',
      variables: {
        colorPrimary: v('--primary') || undefined,
        borderRadius: v('--radius') || undefined,
        fontFamily: v('--font-sans') || undefined,
      },
    };
  }, [resolvedTheme]);
}

function Form({
  amount,
  locale,
  orderId,
  returnUrl,
  cartUrl,
}: {
  amount: number;
  locale: string;
  orderId: string;
  returnUrl: string;
  cartUrl: string;
}) {
  const t = useTranslations('checkout');
  const tc = useTranslations('common');
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setError(null);
    const { error: stripeError } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: returnUrl },
    });
    // Only reached on immediate errors; on success Stripe redirects to return_url.
    if (RETRYABLE_ERRORS.has(stripeError.type)) {
      setError(stripeError.message ?? t('failed'));
      setSubmitting(false);
      return;
    }
    // Terminal failure (decline, unusable intent): settle it like a redirect from Stripe, so the
    // order does not stay pending if the customer leaves. The order page verifies the intent with
    // Stripe and cancels the order.
    const intent = stripeError.payment_intent;
    const target = new URL(returnUrl, window.location.href);
    if (intent?.id && intent.client_secret) {
      target.searchParams.set('payment_intent', intent.id);
      target.searchParams.set('payment_intent_client_secret', intent.client_secret);
    } else {
      try {
        await cancelOrderAction(orderId);
      } catch {
        setError(stripeError.message ?? t('failed'));
        setSubmitting(false);
        return;
      }
    }
    window.location.assign(target.toString());
  };

  const cancel = async () => {
    await cancelOrderAction(orderId);
    router.push(cartUrl);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <PaymentElement options={{ layout: 'tabs' }} />
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={cancel} disabled={submitting}>
          {tc('cancel')}
        </Button>
        <Button type="submit" className="flex-1" size="lg" disabled={!stripe || submitting}>
          {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {submitting ? t('processing') : t('pay', { amount: formatMoney(amount, locale) })}
        </Button>
      </div>
    </form>
  );
}

export function PaymentForm(props: {
  publishableKey: string;
  amount: number;
  locale: string;
  orderId: string;
  returnUrl: string;
  cartUrl: string;
}) {
  const t = useTranslations('checkout');
  const appearance = useStripeAppearance();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    startPaymentAction(props.orderId).then((res) => {
      if (!active) return;
      if (res.ok) setClientSecret(res.clientSecret);
      else setError(res.error === 'notConfigured' ? t('notConfigured') : t('failed'));
    });
    return () => {
      active = false;
    };
  }, [props.orderId, t]);

  if (error)
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  if (!clientSecret) return <Skeleton className="h-64 w-full" />;
  return (
    <Elements
      stripe={getStripe(props.publishableKey)}
      options={{ clientSecret, appearance, locale: props.locale as 'auto' }}
    >
      <Form {...props} />
    </Elements>
  );
}
