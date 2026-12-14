import 'server-only';

import { storefrontApi } from './shop';

export type PaymentOutcome = 'succeeded' | 'processing' | 'failed';

/**
 * Verifies a Stripe PaymentIntent with the shop's publishable key and the client secret
 * Stripe appended to the return URL, then records the outcome on the order.
 *
 * The backend has no Stripe webhook yet, so the status is set from the return URL like the
 * original ShopVirge storefront did, but only after Stripe itself confirmed the payment.
 * See docs/architecture/checkout.md ("Known limitations").
 */
export async function settlePayment(params: {
  orderId: string;
  paymentIntentId: string | undefined;
  clientSecret: string | undefined;
  publishableKey: string | null;
}): Promise<PaymentOutcome> {
  const { orderId, paymentIntentId, clientSecret, publishableKey } = params;
  if (!paymentIntentId || !clientSecret || !publishableKey) return 'failed';

  const res = await fetch(
    `https://api.stripe.com/v1/payment_intents/${encodeURIComponent(paymentIntentId)}?client_secret=${encodeURIComponent(clientSecret)}`,
    { headers: { Authorization: `Bearer ${publishableKey}` }, cache: 'no-store' },
  );
  if (!res.ok) return 'failed';
  const intent = (await res.json()) as { status?: string };

  const api = storefrontApi();
  const order = await api.order(orderId);
  if (intent.status === 'succeeded') {
    if (order.status === 'pending') await api.setOrderStatus(orderId, 'complete');
    return 'succeeded';
  }
  if (intent.status === 'processing') return 'processing';
  if (order.status === 'pending') await api.setOrderStatus(orderId, 'cancelled');
  return 'failed';
}
