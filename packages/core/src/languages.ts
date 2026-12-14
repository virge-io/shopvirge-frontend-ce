import type { LanguageSlot, Locale, ShopLanguage, Translations } from './types';

/** ISO 639-1 codes that can be resolved from a configured language name. */
const ISO_639_1 = (
  'aa ab af ak am ar as az be bg bn bo br bs ca cs cy da de dv el en eo es et eu fa fi fo fr fy ga gd gl ' +
  'gu ha he hi hr ht hu hy id ig is it ja jv ka kk km kn ko ku ky la lb lo lt lv mg mi mk ml mn mr ms mt ' +
  'my nb ne nl nn no ny oc pa pl ps pt qu rm ro ru rw sd si sk sl sm sn so sq sr st su sv sw ta te tg th ' +
  'ti tk tl tn tr ts tt ug uk ur uz vi wo xh yi yo zh zu'
).split(' ');

const nameIndex = (() => {
  const index = new Map<string, Locale>();
  const english = new Intl.DisplayNames(['en'], { type: 'language' });
  for (const code of ISO_639_1) {
    index.set(code, code);
    const en = english.of(code);
    if (en) index.set(en.toLowerCase(), code);
    try {
      const native = new Intl.DisplayNames([code], { type: 'language' }).of(code);
      if (native) index.set(native.toLowerCase(), code);
    } catch {
      /* locale data not available in this runtime */
    }
  }
  return index;
})();

/**
 * Resolves a configured language name ("English", "Nederlands", "nl", "nl-NL") to an ISO 639-1 code.
 * Returns `null` when the name cannot be resolved.
 */
export function resolveLocale(languageName: string | null | undefined): Locale | null {
  if (!languageName) return null;
  const raw = languageName.trim().toLowerCase();
  return nameIndex.get(raw) ?? nameIndex.get(raw.split(/[-_]/)[0] ?? '') ?? null;
}

/** Display name of a locale in its own language, e.g. `nl` → "Nederlands". */
export function nativeLanguageName(locale: Locale): string {
  try {
    const name = new Intl.DisplayNames([locale], { type: 'language' }).of(locale);
    return name ? name.charAt(0).toLocaleUpperCase(locale) + name.slice(1) : locale;
  } catch {
    return locale;
  }
}

export function slotForLocale(
  languages: readonly ShopLanguage[],
  locale: Locale,
): LanguageSlot | null {
  return languages.find((l) => l.locale === locale)?.slot ?? null;
}

export function localeForSlot(
  languages: readonly ShopLanguage[],
  slot: LanguageSlot,
): Locale | null {
  return languages.find((l) => l.slot === slot)?.locale ?? null;
}

/** Picks the text for a slot, falling back to the main language. */
export function translate(text: Translations, slot: LanguageSlot): string {
  return (slot === 'main' ? text.main : text[slot]) || text.main;
}

/**
 * Best match of an `Accept-Language` header against the available locales.
 * Falls back to `fallback` when nothing matches.
 */
export function negotiateLocale(
  acceptLanguage: string | null | undefined,
  available: readonly Locale[],
  fallback: Locale,
): Locale {
  if (!acceptLanguage) return fallback;
  const ranked = acceptLanguage
    .split(',')
    .map((part) => {
      const [tag = '', ...params] = part.trim().split(';');
      const q = params.find((p) => p.trim().startsWith('q='));
      return { tag: tag.toLowerCase(), q: q ? Number(q.trim().slice(2)) : 1 };
    })
    .filter((x) => x.tag && !Number.isNaN(x.q))
    .sort((a, b) => b.q - a.q);
  for (const { tag } of ranked) {
    const base = tag.split('-')[0] ?? '';
    const hit = available.find((l) => l === tag || l === base);
    if (hit) return hit;
  }
  return fallback;
}
