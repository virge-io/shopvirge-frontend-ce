import {
  adminMessages,
  DEFAULT_UI_LOCALE,
  isUiLocale,
  UI_LOCALES,
  type UiLocale,
} from '@shopvirge-ce/i18n';
import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';

export const LOCALE_COOKIE = 'NEXT_LOCALE';

/** The back-office UI language (BF-13): the user's choice (cookie), else the browser's preference. */
async function resolveLocale(): Promise<UiLocale> {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (chosen && isUiLocale(chosen)) return chosen;
  const accept = (await headers()).get('accept-language') ?? '';
  for (const part of accept.split(',')) {
    const lang = part.split(';')[0]?.trim().toLowerCase().split('-')[0] ?? '';
    if ((UI_LOCALES as readonly string[]).includes(lang)) return lang as UiLocale;
  }
  return DEFAULT_UI_LOCALE;
}

export default getRequestConfig(async () => {
  const locale = await resolveLocale();
  return { locale, messages: adminMessages(locale) };
});
