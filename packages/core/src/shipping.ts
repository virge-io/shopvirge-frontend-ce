import { round2 } from './money';
import type { Money, ShippingSettings } from './types';

export interface ShippingEstimate {
  fee: Money;
  freeApplied: boolean;
  threshold: Money | null;
}

/**
 * Client-side shipping estimate (fixed fee with optional free-above threshold).
 * The backend quote (`orders.quote`) is authoritative; this is used for instant feedback.
 */
export function estimateShipping(
  subtotalIncVat: Money,
  hasShippableItems: boolean,
  settings: ShippingSettings,
): ShippingEstimate {
  const threshold = settings.freeAboveEnabled ? settings.freeAboveAmount : null;
  if (!settings.enabled || !hasShippableItems) return { fee: 0, freeApplied: false, threshold };
  if (threshold !== null && subtotalIncVat >= threshold)
    return { fee: 0, freeApplied: true, threshold };
  return { fee: round2(settings.fixedFee), freeApplied: false, threshold };
}
