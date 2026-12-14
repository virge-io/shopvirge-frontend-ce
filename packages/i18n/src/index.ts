import adminEn from '../messages/admin.en.json';
import adminNl from '../messages/admin.nl.json';
import commonEn from '../messages/common.en.json';
import commonNl from '../messages/common.nl.json';
import storefrontEn from '../messages/storefront.en.json';
import storefrontNl from '../messages/storefront.nl.json';

/** UI languages that ship with translations. Add a locale here plus its JSON files to contribute one. */
export const UI_LOCALES = ['en', 'nl'] as const;
export type UiLocale = (typeof UI_LOCALES)[number];
export const DEFAULT_UI_LOCALE: UiLocale = 'en';

/** Right-to-left scripts; used to set `dir` on <html>. */
const RTL = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv']);
export const textDirection = (locale: string): 'rtl' | 'ltr' =>
  RTL.has(locale.split('-')[0] ?? '') ? 'rtl' : 'ltr';

export const isUiLocale = (locale: string): locale is UiLocale =>
  (UI_LOCALES as readonly string[]).includes(locale);
export const uiLocaleFor = (locale: string): UiLocale =>
  isUiLocale(locale) ? locale : DEFAULT_UI_LOCALE;

export type StorefrontMessages = typeof commonEn & typeof storefrontEn;
export type AdminMessages = typeof commonEn & typeof adminEn;

const storefront: Record<UiLocale, StorefrontMessages> = {
  en: { ...commonEn, ...storefrontEn },
  nl: { ...commonNl, ...storefrontNl },
};
const admin: Record<UiLocale, AdminMessages> = {
  en: { ...commonEn, ...adminEn },
  nl: { ...commonNl, ...adminNl },
};

/** Storefront messages; unknown locales (e.g. a shop language without UI translation) fall back to English. */
export const storefrontMessages = (locale: string): StorefrontMessages =>
  storefront[uiLocaleFor(locale)];
export const adminMessages = (locale: string): AdminMessages => admin[uiLocaleFor(locale)];
