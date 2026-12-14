import { describe, expect, it } from 'vitest';

import { adminMessages, storefrontMessages, textDirection, UI_LOCALES } from '../src';

const keys = (obj: object, prefix = ''): string[] =>
  Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v as object, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

describe('translations', () => {
  it.each(UI_LOCALES)('storefront %s has the same keys as en', (locale) => {
    expect(keys(storefrontMessages(locale)).sort()).toEqual(keys(storefrontMessages('en')).sort());
  });
  it.each(UI_LOCALES)('admin %s has the same keys as en', (locale) => {
    expect(keys(adminMessages(locale)).sort()).toEqual(keys(adminMessages('en')).sort());
  });
  it('falls back to English and detects RTL', () => {
    expect(storefrontMessages('fr')).toBe(storefrontMessages('en'));
    expect(textDirection('ar')).toBe('rtl');
    expect(textDirection('nl')).toBe('ltr');
  });
});
