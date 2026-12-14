import type { AdminMessages, UiLocale } from '@shopvirge-ce/i18n';

declare module 'next-intl' {
  interface AppConfig {
    Locale: UiLocale;
    Messages: AdminMessages;
  }
}
