'use server';

import {
  hasMixedPlans,
  maxQuantity,
  priceCart,
  ShopApiError,
  type CartLine,
  type OrderQuote,
  type PricePlan,
} from '@shopvirge-ce/core';
import { checkoutSchema } from '@shopvirge-ce/core/schemas';
import { z } from 'zod';

import { getLocaleContext, imageUrl, storefrontApi } from './shop';

/**
 * Server Actions: the browser never talks to the backend directly. This keeps one API URL
 * (server-side), avoids CORS configuration and lets us validate input on the server.
 */

const linesSchema = z
  .array(
    z.object({
      productId: z.string().min(1),
      quantity: z.number().int().positive().max(999),
      plan: z.enum(['onetime', 'monthly', 'yearly']),
    }),
  )
  .max(100);

export interface CartViewLine {
  productId: string;
  plan: PricePlan;
  quantity: number;
  maxQuantity: number | null;
  name: string;
  handle: string;
  slug: string;
  image: string | null;
  unitPrice: number;
  lineTotal: number;
}

export interface CartView {
  lines: CartViewLine[];
  /** Lines that were dropped (product gone or no longer priced); the client syncs its store. */
  removed: CartLine[];
  quote: OrderQuote | null;
  mixedPlans: boolean;
}

export async function priceCartAction(locale: string, rawLines: CartLine[]): Promise<CartView> {
  const lines = linesSchema.parse(rawLines);
  const { slot, settings } = await getLocaleContext(locale);
  const api = storefrontApi();
  const products = await api.cartProducts(slot, [...new Set(lines.map((l) => l.productId))]);
  const limits = { stockEnabled: settings.toggles.stockEnabled };
  const priced = priceCart(lines, products, limits);
  const view: CartViewLine[] = priced.lines.map((l) => {
    const max = maxQuantity(l.product, limits);
    return {
      productId: l.productId,
      plan: l.plan,
      quantity: l.quantity,
      maxQuantity: Number.isFinite(max) ? max : null,
      name: l.product.name,
      handle: l.product.handle,
      slug: l.product.slug,
      image: l.product.images[0]
        ? imageUrl(l.product.images[0], { width: 200, height: 200 })
        : null,
      unitPrice: l.unitPrice,
      lineTotal: l.lineTotal,
    };
  });
  let quote: OrderQuote | null = null;
  if (priced.lines.length > 0 && !hasMixedPlans(priced.lines)) {
    try {
      quote = await api.quote(priced.lines);
    } catch {
      quote = null; // the client falls back to its own estimate; the order step re-validates
    }
  }
  return { lines: view, removed: priced.removed, quote, mixedPlans: hasMixedPlans(priced.lines) };
}

export type PlaceOrderResult =
  | { ok: true; orderId: string }
  | {
      ok: false;
      error: 'validation' | 'outOfStock' | 'notFound' | 'mixedPlans' | 'unknown';
      fieldErrors?: Record<string, string>;
    };

export async function placeOrderAction(
  locale: string,
  rawLines: CartLine[],
  form: { email: string; notes?: string; acceptTerms: boolean },
): Promise<PlaceOrderResult> {
  const parsed = checkoutSchema.safeParse(form);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] = issue.message;
    return { ok: false, error: 'validation', fieldErrors };
  }
  const lines = linesSchema.parse(rawLines);
  if (lines.length === 0) return { ok: false, error: 'notFound' };
  if (hasMixedPlans(lines)) return { ok: false, error: 'mixedPlans' };

  const { slot, settings } = await getLocaleContext(locale);
  const api = storefrontApi();
  const products = await api.cartProducts(
    slot,
    lines.map((l) => l.productId),
  );
  const priced = priceCart(lines, products, { stockEnabled: settings.toggles.stockEnabled });
  if (priced.removed.length > 0) return { ok: false, error: 'notFound' };

  try {
    const order = await api.createOrder({
      email: parsed.data.email,
      notes: parsed.data.notes,
      lines: priced.lines.map((l) => ({ ...l, productName: l.product.name })),
    });
    return { ok: true, orderId: order.id };
  } catch (err) {
    if (err instanceof ShopApiError && err.status === 400)
      return { ok: false, error: 'outOfStock' };
    if (err instanceof ShopApiError && err.status === 404) return { ok: false, error: 'notFound' };
    return { ok: false, error: 'unknown' };
  }
}

export type StartPaymentResult =
  | { ok: true; clientSecret: string }
  | { ok: false; error: 'outOfStock' | 'notConfigured' | 'unknown' };

export async function startPaymentAction(orderId: string): Promise<StartPaymentResult> {
  const id = z.uuid().parse(orderId);
  const api = storefrontApi();
  try {
    if (!(await api.inStock(id))) return { ok: false, error: 'outOfStock' };
    const { clientSecret } = await api.createPaymentIntent(id);
    return { ok: true, clientSecret };
  } catch (err) {
    if (
      err instanceof ShopApiError &&
      (err.status === 400 || err.status === 503 || err.status === 502)
    )
      return { ok: false, error: 'notConfigured' };
    return { ok: false, error: 'unknown' };
  }
}

export async function cancelOrderAction(orderId: string): Promise<void> {
  const id = z.uuid().parse(orderId);
  const api = storefrontApi();
  const order = await api.order(id);
  if (order.status === 'pending') await api.setOrderStatus(id, 'cancelled');
}
