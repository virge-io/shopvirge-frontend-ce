/**
 * Validation schemas shared by forms and tests (SF-20, BF-21).
 * Error messages are i18n message keys (namespace `validation`), translated by the apps.
 */
import { z } from 'zod';

import { TAX_CATEGORIES } from './types';

export const V = {
  required: 'validation.required',
  email: 'validation.email',
  acceptTerms: 'validation.acceptTerms',
  positive: 'validation.positive',
  integer: 'validation.integer',
  url: 'validation.url',
  color: 'validation.color',
  dateRange: 'validation.dateRange',
  discount: 'validation.discount',
  key: 'validation.key',
} as const;

const optionalText = z.string().trim().optional().default('');
const requiredText = z.string().trim().min(1, V.required);
const money = z.number({ error: V.positive }).nonnegative(V.positive);
const optionalMoney = money.nullable();

export const translationsSchema = z.object({
  main: requiredText,
  alt1: optionalText,
  alt2: optionalText,
});
export const optionalTranslationsSchema = z.object({
  main: z.string().trim().default(''),
  alt1: optionalText,
  alt2: optionalText,
});

/* ------------------------------------------------------------------ storefront checkout */

export const checkoutSchema = z.object({
  email: z.email(V.email),
  notes: z.string().max(1000).optional().default(''),
  acceptTerms: z.literal(true, { error: V.acceptTerms }),
});
export type CheckoutForm = z.infer<typeof checkoutSchema>;

/* ------------------------------------------------------------------ back-office */

export const productFormSchema = z
  .object({
    sku: z.string().trim().max(64).optional().default(''),
    categoryId: z.string().nullable(),
    name: translationsSchema,
    descriptionShort: translationsSchema,
    description: translationsSchema,
    priceExVat: optionalMoney,
    recurringMonthlyExVat: optionalMoney,
    recurringYearlyExVat: optionalMoney,
    discountedPriceExVat: optionalMoney,
    discountedFrom: z.string().nullable(),
    discountedTo: z.string().nullable(),
    taxCategory: z.enum(TAX_CATEGORIES as unknown as [string, ...string[]]),
    stock: z.number().int(V.integer).nonnegative(V.positive).nullable(),
    maxOne: z.boolean(),
    shippable: z.boolean(),
    digital: z.string().nullable(),
    featured: z.boolean(),
    isNew: z.boolean(),
    images: z.array(z.string().nullable()).max(6),
    tagIds: z.array(z.string()),
    attributeOptionIds: z.array(z.string()),
  })
  .refine(
    (v) =>
      v.priceExVat !== null || v.recurringMonthlyExVat !== null || v.recurringYearlyExVat !== null,
    {
      message: V.required,
      path: ['priceExVat'],
    },
  )
  .refine(
    (v) =>
      v.discountedPriceExVat === null ||
      v.priceExVat === null ||
      v.discountedPriceExVat < v.priceExVat,
    {
      message: V.discount,
      path: ['discountedPriceExVat'],
    },
  )
  .refine((v) => !v.discountedFrom || !v.discountedTo || v.discountedFrom <= v.discountedTo, {
    message: V.dateRange,
    path: ['discountedTo'],
  });
export type ProductForm = z.infer<typeof productFormSchema>;

export const categoryFormSchema = z.object({
  name: translationsSchema,
  description: optionalTranslationsSchema,
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, V.color),
  icon: z.string().nullable(),
  images: z.object({
    main: z.string().optional(),
    alt1: z.string().optional(),
    alt2: z.string().optional(),
  }),
});
export type CategoryForm = z.infer<typeof categoryFormSchema>;

export const tagFormSchema = z.object({
  key: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]*$/, V.key)
    .default(''),
  name: translationsSchema,
});
export type TagForm = z.infer<typeof tagFormSchema>;

export const attributeFormSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, V.required)
    .regex(/^[a-z0-9_-]+$/, V.key),
  unit: z.string().trim().nullable(),
  name: translationsSchema,
});
export type AttributeForm = z.infer<typeof attributeFormSchema>;

export const apiKeyFormSchema = z.object({ name: z.string().trim().min(1, V.required).max(100) });

const languageFieldsSchema = z.object({
  language_name: requiredText,
  menu_items: z.record(z.string(), z.string()),
  static_texts: z.object({
    about: z.string(),
    terms: z.string(),
    privacy_policy: z.string(),
    return_policy: z.string(),
  }),
});

const optionalUrl = z
  .string()
  .trim()
  .refine((v) => v === '' || /^https?:\/\/\S+$/.test(v), V.url)
  .nullable()
  .optional();

/** Shop configuration (BF-09/BF-21). Mirrors the backend ConfigurationV1 document. */
export const shopConfigSchema = z.object({
  short_shop_name: requiredText,
  logo: z.string(),
  main_banner: z.string(),
  alt1_banner: z.string().nullable().optional(),
  alt2_banner: z.string().nullable().optional(),
  gradient_percentage: z.number().min(0).max(100).optional(),
  google_analytics_id: z
    .string()
    .trim()
    .refine((v) => v === '' || /^(G|UA)-[A-Z0-9-]+$/i.test(v), V.required)
    .nullable()
    .optional(),
  languages: z.object({
    main: languageFieldsSchema,
    alt1: languageFieldsSchema.nullable().optional(),
    alt2: languageFieldsSchema.nullable().optional(),
  }),
  contact: z.object({
    company: requiredText,
    email: z.email(V.email),
    phone: z.string(),
    address: z.string(),
    zip_code: z.string(),
    city: z.string(),
    website: optionalUrl,
    twitter: optionalUrl,
    facebook: optionalUrl,
    instagram: optionalUrl,
    linkedin: optionalUrl,
    tiktok: optionalUrl,
  }),
  toggles: z.record(z.string(), z.boolean()),
  legal: z
    .object({
      kvk_number: z.string().nullable().optional(),
      btw_number: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  shipping: z
    .object({
      enabled: z.boolean().optional(),
      method: z.string().optional(),
      fixed_fee: money.optional(),
      vat_calculation_enabled: z.boolean().optional(),
      free_shipping_above_enabled: z.boolean().optional(),
      free_shipping_above_amount: money.optional(),
    })
    .nullable()
    .optional(),
  order_status_mails: z
    .object({
      owner_notification_enabled: z.boolean().optional(),
      owner_notification_email: z.string().nullable().optional(),
      copy_enabled: z.boolean().optional(),
      copy_email: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
});
export type ShopConfigForm = z.infer<typeof shopConfigSchema>;
