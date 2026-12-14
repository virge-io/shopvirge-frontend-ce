'use client';

import { formatMoney, type Money } from '@shopvirge-ce/core';
import { useFormatter, useLocale } from 'next-intl';

/** Locale-aware formatting for money and dates in the back-office UI language. */
export function useFormat() {
  const locale = useLocale();
  const format = useFormatter();
  return {
    money: (amount: Money | null | undefined) =>
      amount === null || amount === undefined ? '—' : formatMoney(amount, locale),
    date: (iso: string | null | undefined) =>
      iso ? format.dateTime(new Date(iso), { dateStyle: 'medium' }) : '—',
    dateTime: (iso: string | null | undefined) =>
      iso ? format.dateTime(new Date(iso), { dateStyle: 'medium', timeStyle: 'short' }) : '—',
    relative: (iso: string | null | undefined) =>
      iso ? format.relativeTime(new Date(iso), new Date()) : '—',
  };
}
