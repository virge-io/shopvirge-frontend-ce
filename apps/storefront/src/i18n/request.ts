import { storefrontMessages } from '@shopvirge-ce/i18n';
import { getRequestConfig } from 'next-intl/server';

/**
 * UI messages per request. The locale comes from the `[locale]` segment (set via setRequestLocale).
 * Shop languages without UI translations fall back to English UI texts; content stays localized.
 */
export default getRequestConfig(async ({ requestLocale }) => {
  const locale = (await requestLocale) ?? 'en';
  return { locale, messages: storefrontMessages(locale) };
});
