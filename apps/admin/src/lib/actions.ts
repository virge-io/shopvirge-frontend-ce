'use server';

import { isUiLocale } from '@shopvirge-ce/i18n';
import { cookies } from 'next/headers';

import { signOut } from '@/auth';
import { LOCALE_COOKIE } from '@/i18n/request';

/** BF-12: sign out of the back-office (ends the Auth.js session). */
export async function signOutAction() {
  await signOut({ redirectTo: '/login' });
}

/** BF-13: switch the back-office UI language. */
export async function setUiLocaleAction(locale: string) {
  if (!isUiLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });
}
