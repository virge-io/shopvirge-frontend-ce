import type { ShopConfiguration } from './api';

export type ChecklistItemId = 'legal-texts' | 'catalogue' | 'payments' | 'analytics';

export interface ChecklistItem {
  id: ChecklistItemId;
  done: boolean;
  /** Back-office path where the item can be fixed. */
  href: string;
}

export interface ChecklistInput {
  config: ShopConfiguration;
  stripePublicKey: string | null;
  categoryCount: number;
  productCount: number;
}

const MIN_LEGAL_TEXT_LENGTH = 60;

/** Launch checklist (BF-10). Status is derived from shop data, never stored. */
export function computeChecklist({
  config,
  stripePublicKey,
  categoryCount,
  productCount,
}: ChecklistInput): ChecklistItem[] {
  const texts = config.languages?.main?.static_texts;
  const legalDone = Boolean(
    texts &&
    [texts.terms, texts.privacy_policy, texts.return_policy].every(
      (t) => (t ?? '').trim().length >= MIN_LEGAL_TEXT_LENGTH,
    ),
  );
  return [
    { id: 'legal-texts', done: legalDone, href: '/settings#texts' },
    { id: 'catalogue', done: categoryCount > 0 && productCount > 0, href: '/products' },
    { id: 'payments', done: Boolean(stripePublicKey), href: '/settings#payments' },
    { id: 'analytics', done: Boolean(config.google_analytics_id), href: '/settings#analytics' },
  ];
}
