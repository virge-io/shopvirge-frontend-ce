import { round2 } from './money';
import type { CatalogProduct, Money, PricePlan } from './types';

/** What the browser persists: references only, never prices (prices come from the backend). */
export interface CartLine {
  productId: string;
  quantity: number;
  plan: PricePlan;
}

export interface PricedCartLine extends CartLine {
  product: CatalogProduct;
  unitPrice: Money;
  lineTotal: Money;
}

export interface CartLimits {
  stockEnabled: boolean;
}

/**
 * Maximum quantity allowed for a product, or `Infinity`: the lower of the max-one cap and, with
 * stock tracking on, the available stock (SF-10, SF-17). Shared by adding to the cart and pricing it.
 */
export function maxQuantity(
  product: Pick<CatalogProduct, 'maxOne' | 'stock'>,
  limits: CartLimits,
): number {
  const cap = product.maxOne ? 1 : Number.POSITIVE_INFINITY;
  const stock =
    limits.stockEnabled && product.stock !== null
      ? Math.max(0, product.stock)
      : Number.POSITIVE_INFINITY;
  return Math.min(cap, stock);
}

export function unitPriceFor(product: CatalogProduct, plan: PricePlan): Money | null {
  if (plan === 'monthly') return product.recurringMonthly;
  if (plan === 'yearly') return product.recurringYearly;
  return product.price;
}

/** Adds or increments a line, clamped to the allowed maximum. */
export function addLine(
  lines: readonly CartLine[],
  product: Pick<CatalogProduct, 'id' | 'maxOne' | 'stock'>,
  quantity: number,
  plan: PricePlan,
  limits: CartLimits,
): CartLine[] {
  const max = maxQuantity(product, limits);
  const existing = lines.find((l) => l.productId === product.id && l.plan === plan);
  if (existing) {
    const next = Math.min(max, existing.quantity + quantity);
    if (next <= 0) return lines.filter((l) => l !== existing);
    return lines.map((l) => (l === existing ? { ...l, quantity: next } : l));
  }
  if (max <= 0) return [...lines];
  return [...lines, { productId: product.id, quantity: Math.min(max, quantity), plan }];
}

export function setQuantity(
  lines: readonly CartLine[],
  productId: string,
  plan: PricePlan,
  quantity: number,
): CartLine[] {
  if (quantity <= 0) return lines.filter((l) => !(l.productId === productId && l.plan === plan));
  return lines.map((l) => (l.productId === productId && l.plan === plan ? { ...l, quantity } : l));
}

/**
 * Joins persisted lines with fresh product data. Lines whose product no longer exists,
 * or has no price for the plan, are reported in `removed`.
 */
export function priceCart(
  lines: readonly CartLine[],
  products: readonly CatalogProduct[],
  limits: CartLimits,
): { lines: PricedCartLine[]; removed: CartLine[]; subtotal: Money; hasShippable: boolean } {
  const byId = new Map(products.map((p) => [p.id, p]));
  const priced: PricedCartLine[] = [];
  const removed: CartLine[] = [];
  for (const line of lines) {
    const product = byId.get(line.productId);
    const unitPrice = product ? unitPriceFor(product, line.plan) : null;
    if (!product || unitPrice === null) {
      removed.push(line);
      continue;
    }
    const quantity = Math.min(line.quantity, maxQuantity(product, limits));
    if (quantity <= 0) {
      removed.push(line);
      continue;
    }
    priced.push({ ...line, quantity, product, unitPrice, lineTotal: round2(unitPrice * quantity) });
  }
  const subtotal = round2(priced.reduce((sum, l) => sum + l.lineTotal, 0));
  return {
    lines: priced,
    removed,
    subtotal,
    hasShippable: priced.some((l) => l.product.shippable),
  };
}

export const cartItemCount = (lines: readonly CartLine[]): number =>
  lines.reduce((n, l) => n + l.quantity, 0);

/** Orders must use a single plan type (the backend creates one payment intent or subscription). */
export const hasMixedPlans = (lines: readonly CartLine[]): boolean =>
  new Set(lines.map((l) => l.plan)).size > 1;
