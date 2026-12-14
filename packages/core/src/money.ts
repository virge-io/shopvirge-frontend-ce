import type { Locale, Money } from './types';

export const CURRENCY = 'EUR';

export const round2 = (value: number): Money => Math.round((value + Number.EPSILON) * 100) / 100;

/** Gross price from a net price and VAT percentage (e.g. 21). */
export const withVat = (exVat: Money, vatPercentage: number): Money =>
  round2(exVat * (1 + vatPercentage / 100));

/** Net price from a gross price and VAT percentage. */
export const withoutVat = (incVat: Money, vatPercentage: number): Money =>
  round2(incVat / (1 + vatPercentage / 100));

export function formatMoney(amount: Money, locale: Locale, currency: string = CURRENCY): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
}

/** Whether a discount window is active at `now`. Open-ended bounds are allowed. */
export function isDiscountActive(
  from: string | null | undefined,
  to: string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (from && new Date(from) > now) return false;
  if (to && new Date(to) < now) return false;
  return true;
}
