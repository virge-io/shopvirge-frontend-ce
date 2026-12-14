import { type LanguageSlot, ShopApiError, type ShopConfiguration } from '@shopvirge-ce/core';
import type { ShopConfigForm } from '@shopvirge-ce/core/schemas';

export const TOGGLES = [
  'show_new_products',
  'show_featured_products',
  'show_categories',
  'show_shop_name',
  'show_nav_categories',
  'enable_stock_on_products',
  'enable_attributes_for_categories',
  'force_unique_product_names',
] as const;
export type ToggleKey = (typeof TOGGLES)[number];

export const STATIC_TEXTS = ['about', 'terms', 'privacy_policy', 'return_policy'] as const;
export const ALT_SLOTS = ['alt1', 'alt2'] as const satisfies readonly LanguageSlot[];

/** Content languages the shop can use; stored by English name, which the storefront maps to a locale. */
export const LANGUAGE_CODES = [
  'en',
  'nl',
  'de',
  'fr',
  'es',
  'it',
  'pt',
  'da',
  'sv',
  'nb',
  'fi',
  'pl',
  'cs',
  'tr',
  'el',
  'ar',
  'he',
  'ja',
  'zh',
];
export const englishLanguageName = (code: string) =>
  new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? code;

type LanguageBlock = NonNullable<ShopConfigForm['languages']['alt1']>;

export function emptyLanguage(menuItems: Record<string, string> = {}): LanguageBlock {
  return {
    language_name: '',
    menu_items: { ...menuItems },
    static_texts: { about: '', terms: '', privacy_policy: '', return_policy: '' },
  };
}

function language(block: unknown, menuItems?: Record<string, string>): LanguageBlock {
  const b = (block ?? {}) as Partial<LanguageBlock> & {
    static_texts?: Partial<LanguageBlock['static_texts']> | null;
  };
  const texts: Partial<LanguageBlock['static_texts']> = b.static_texts ?? {};
  return {
    language_name: b.language_name ?? '',
    menu_items: { ...(menuItems ?? {}), ...(b.menu_items ?? {}) },
    static_texts: {
      about: texts.about ?? '',
      terms: texts.terms ?? '',
      privacy_policy: texts.privacy_policy ?? '',
      return_policy: texts.return_policy ?? '',
    },
  };
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Backend document → form values: every field present, no nulls where inputs expect text. */
export function toConfigForm(config: ShopConfiguration): ShopConfigForm {
  const c = config as unknown as Record<string, unknown> & ShopConfiguration;
  const main = language(c.languages?.main);
  const toggles = (c.toggles ?? {}) as Record<string, boolean | undefined>;
  const contact = (c.contact ?? {}) as Record<string, unknown>;
  const shipping = (c.shipping ?? {}) as Record<string, unknown>;
  return {
    short_shop_name: str(c.short_shop_name),
    logo: str(c.logo),
    main_banner: str(c.main_banner),
    alt1_banner: str(c.alt1_banner) || null,
    alt2_banner: str(c.alt2_banner) || null,
    google_analytics_id: str(c.google_analytics_id),
    languages: {
      main,
      alt1: c.languages?.alt1 ? language(c.languages.alt1, main.menu_items) : null,
      alt2: c.languages?.alt2 ? language(c.languages.alt2, main.menu_items) : null,
    },
    contact: {
      company: str(contact.company),
      email: str(contact.email),
      phone: str(contact.phone),
      address: str(contact.address),
      zip_code: str(contact.zip_code),
      city: str(contact.city),
      website: str(contact.website),
      twitter: str(contact.twitter),
      facebook: str(contact.facebook),
      instagram: str(contact.instagram),
      linkedin: str(contact.linkedin),
      tiktok: str(contact.tiktok),
    },
    toggles: {
      ...Object.fromEntries(Object.entries(toggles).map(([k, v]) => [k, Boolean(v)])),
      ...Object.fromEntries(TOGGLES.map((k) => [k, Boolean(toggles[k])])),
      language_alt1_enabled: Boolean(toggles.language_alt1_enabled),
      language_alt2_enabled: Boolean(toggles.language_alt2_enabled),
    },
    shipping: {
      enabled: Boolean(shipping.enabled),
      method: typeof shipping.method === 'string' ? shipping.method : 'fixed',
      fixed_fee: typeof shipping.fixed_fee === 'number' ? shipping.fixed_fee : 0,
      vat_calculation_enabled: Boolean(shipping.vat_calculation_enabled),
      free_shipping_above_enabled: Boolean(shipping.free_shipping_above_enabled),
      free_shipping_above_amount:
        typeof shipping.free_shipping_above_amount === 'number'
          ? shipping.free_shipping_above_amount
          : 0,
    },
  };
}

const orNull = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null);

/**
 * Form values → backend document. Starts from the stored document, so fields this form does not
 * edit (and fields added by newer backends) are kept as they are.
 */
export function fromConfigForm(
  form: ShopConfigForm,
  original: ShopConfiguration,
): ShopConfiguration {
  const contact = Object.fromEntries(
    Object.entries(form.contact).map(([k, v]) => [
      k,
      ['company', 'email', 'phone', 'address', 'zip_code', 'city'].includes(k)
        ? (v ?? '')
        : orNull(v as string | null),
    ]),
  );
  return {
    ...original,
    short_shop_name: form.short_shop_name.trim(),
    logo: form.logo,
    main_banner: form.main_banner,
    alt1_banner: orNull(form.alt1_banner),
    alt2_banner: orNull(form.alt2_banner),
    google_analytics_id: orNull(form.google_analytics_id),
    languages: {
      ...original.languages,
      main: form.languages.main,
      alt1: form.toggles.language_alt1_enabled
        ? (form.languages.alt1 ?? null)
        : (original.languages?.alt1 ?? null),
      alt2: form.toggles.language_alt2_enabled
        ? (form.languages.alt2 ?? null)
        : (original.languages?.alt2 ?? null),
    },
    contact: { ...original.contact, ...contact },
    toggles: { ...original.toggles, ...form.toggles },
    shipping: form.shipping
      ? { ...(original.shipping ?? {}), ...form.shipping }
      : original.shipping,
  } as ShopConfiguration;
}

/**
 * The backend refuses to switch on unique product names (409) while two products share a name,
 * and names the first duplicate in its message. Returns that name, or null for any other error.
 */
export function duplicateProductName(error: unknown): string | null {
  if (!(error instanceof ShopApiError) || error.status !== 409) return null;
  return /duplicate product name '(.+)'/.exec(error.message)?.[1] ?? null;
}
