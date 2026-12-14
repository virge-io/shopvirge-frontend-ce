/**
 * The only place where generated DTOs of `@shopvirge/shopvirge-client` are translated into
 * the domain model (and back). Apps never import DTO types directly (NFR-14).
 */
import type {
  ApiKeyCreated,
  ApiKeyRead,
  AttributeWithOptionsSchema,
  AvailableAttributeSchema,
  CategoryCreate,
  CategorySchema,
  ConfigurationV1_Output,
  OrderItem_Output,
  OrderQuote as OrderQuoteDto,
  OrderSchema,
  ProductCreate,
  ProductResponse,
  ProductWithDefaultPrice,
  RestoreReport,
  RevisionDetail,
  RevisionSummary,
  ShopConfig,
  ShopSchema,
  TagSchema,
  TrashItem as TrashItemDto,
} from '@shopvirge/shopvirge-client';

import { imageKey } from './images';
import { resolveLocale, translate } from './languages';
import { isDiscountActive, round2, withVat } from './money';
import { slugify } from './slug';
import type {
  ApiKey,
  Attribute,
  CatalogCategory,
  CatalogFacet,
  CatalogProduct,
  Category,
  CategoryInput,
  LanguageSlot,
  MintedApiKey,
  Order,
  OrderLine,
  OrderQuote,
  PricePlan,
  Product,
  ProductInput,
  RestoreResult,
  Revision,
  RevisionEntityType,
  RevisionWithData,
  ShopLanguage,
  ShopSettings,
  StaticTexts,
  Tag,
  TaxCategory,
  Translations,
  TrashItem,
  VatRates,
} from './types';
import { TAX_CATEGORIES } from './types';

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

const asTaxCategory = (v: string | null | undefined): TaxCategory =>
  (TAX_CATEGORIES as readonly string[]).includes(v ?? '') ? (v as TaxCategory) : 'vat_standard';

const asPlan = (v: string | null | undefined): PricePlan =>
  v === 'monthly' || v === 'yearly' ? v : 'onetime';

/** Builds `Translations` from flat `main_x / alt1_x / alt2_x` fields. */
function pickTranslations(source: object | null | undefined, field: string): Translations {
  const s = (source ?? {}) as Record<string, unknown>;
  const val = (slot: LanguageSlot) => {
    const v = s[`${slot}_${field}`];
    return typeof v === 'string' && v.length > 0 ? v : undefined;
  };
  const out: Translations = { main: val('main') ?? '' };
  const alt1 = val('alt1');
  const alt2 = val('alt2');
  if (alt1 !== undefined) out.alt1 = alt1;
  if (alt2 !== undefined) out.alt2 = alt2;
  return out;
}

/** Flattens `Translations` into `main_x / alt1_x / alt2_x` fields (empty alt values become `null`). */
function flattenTranslations(field: string, t: Translations): Record<string, string | null> {
  return {
    [`main_${field}`]: t.main,
    [`alt1_${field}`]: t.alt1?.trim() ? t.alt1 : null,
    [`alt2_${field}`]: t.alt2?.trim() ? t.alt2 : null,
  };
}

/* ------------------------------------------------------------------ shop & config */

export function toVatRates(shop: ShopSchema): VatRates {
  return {
    vat_standard: shop.vat_standard,
    vat_lower_1: shop.vat_lower_1,
    vat_lower_2: shop.vat_lower_2,
    vat_lower_3: shop.vat_lower_3,
    vat_special: shop.vat_special,
    vat_zero: shop.vat_zero,
  };
}

export function toShopLanguages(config: ConfigurationV1_Output): ShopLanguage[] {
  const result: ShopLanguage[] = [];
  const enabled: Record<LanguageSlot, boolean> = {
    main: true,
    alt1: Boolean(config.toggles?.language_alt1_enabled),
    alt2: Boolean(config.toggles?.language_alt2_enabled),
  };
  for (const slot of ['main', 'alt1', 'alt2'] as const) {
    const lang = config.languages?.[slot];
    if (!lang || !enabled[slot]) continue;
    const locale = resolveLocale(lang.language_name);
    if (!locale || result.some((r) => r.locale === locale)) continue;
    result.push({ slot, locale, name: lang.language_name });
  }
  if (result.length === 0) result.push({ slot: 'main', locale: 'en', name: 'English' });
  return result;
}

export function toShopSettings(dto: ShopConfig): ShopSettings {
  const c = dto.config;
  const languages = toShopLanguages(c);
  const staticTexts: Partial<Record<LanguageSlot, StaticTexts>> = {};
  for (const { slot } of languages) {
    const t = c.languages?.[slot]?.static_texts;
    if (t) {
      staticTexts[slot] = {
        about: t.about,
        terms: t.terms,
        privacyPolicy: t.privacy_policy,
        returnPolicy: t.return_policy,
      };
    }
  }
  const socials: ShopSettings['contact']['socials'] = {};
  for (const key of ['twitter', 'facebook', 'instagram', 'linkedin', 'tiktok'] as const) {
    const v = c.contact?.[key];
    if (v) socials[key] = v;
  }
  const banners: ShopSettings['banners'] = {};
  if (c.main_banner) banners.main = c.main_banner;
  if (c.alt1_banner) banners.alt1 = c.alt1_banner;
  if (c.alt2_banner) banners.alt2 = c.alt2_banner;

  return {
    name: c.short_shop_name,
    logo: c.logo || null,
    banners,
    languages,
    defaultLocale: languages[0]!.locale,
    toggles: {
      showNewProducts: c.toggles?.show_new_products ?? true,
      showFeaturedProducts: c.toggles?.show_featured_products ?? true,
      showCategories: c.toggles?.show_categories ?? true,
      showShopName: c.toggles?.show_shop_name ?? true,
      showNavCategories: c.toggles?.show_nav_categories ?? true,
      alt1Enabled: c.toggles?.language_alt1_enabled ?? false,
      alt2Enabled: c.toggles?.language_alt2_enabled ?? false,
      stockEnabled: c.toggles?.enable_stock_on_products ?? false,
      attributesForCategories: c.toggles?.enable_attributes_for_categories ?? false,
      forceUniqueProductNames: c.toggles?.force_unique_product_names ?? false,
    },
    shipping: {
      enabled: c.shipping?.enabled ?? false,
      fixedFee: c.shipping?.fixed_fee ?? 0,
      freeAboveEnabled: c.shipping?.free_shipping_above_enabled ?? false,
      freeAboveAmount: c.shipping?.free_shipping_above_amount ?? 0,
    },
    contact: {
      company: c.contact?.company ?? '',
      email: c.contact?.email ?? '',
      phone: c.contact?.phone ?? '',
      address: c.contact?.address ?? '',
      zipCode: c.contact?.zip_code ?? '',
      city: c.contact?.city ?? '',
      website: c.contact?.website ?? null,
      socials,
    },
    staticTexts,
    googleAnalyticsId: c.google_analytics_id || null,
    stripePublicKey: dto.stripe_public_key || null,
  };
}

/* ------------------------------------------------------------------ catalogue (storefront) */

/**
 * Optional fields added to the public catalogue endpoint by the Community Edition backend
 * changes. Older backends omit them; the mapper falls back gracefully.
 */
export type ProductResponseDto = ProductResponse & {
  category_id?: string | null;
  tag_ids?: string[] | null;
  attribute_option_ids?: string[] | null;
  modified_at?: string | null;
};

export interface CatalogMapContext {
  /** Lookup to recover `categoryId` from a localized category name on older backends. */
  categoryIdByName?: ReadonlyMap<string, string>;
  forceUniqueProductNames?: boolean;
  now?: Date;
}

export function toCatalogProduct(
  dto: ProductResponseDto,
  ctx: CatalogMapContext = {},
): CatalogProduct {
  const vat = dto.tax_percentage ?? 0;
  const priceEx = num(dto.price);
  const discountEx = num(dto.discounted_price);
  const discountActive =
    discountEx !== null &&
    priceEx !== null &&
    discountEx < priceEx &&
    isDiscountActive(dto.discounted_from, dto.discounted_to, ctx.now);
  const effectiveEx = discountActive ? discountEx : priceEx;
  const images = [dto.image_1, dto.image_2, dto.image_3, dto.image_4, dto.image_5, dto.image_6]
    .map(imageKey)
    .filter((k): k is string => k !== null);
  const monthly = num(dto.recurring_price_monthly);
  const yearly = num(dto.recurring_price_yearly);

  return {
    id: dto.id,
    handle: ctx.forceUniqueProductNames ? slugify(dto.name) : dto.sku || dto.short_id || dto.id,
    sku: dto.sku ?? null,
    slug: slugify(dto.name) || 'product',
    name: dto.name,
    descriptionShort: dto.description_short ?? '',
    description: dto.description ?? '',
    categoryId: dto.category_id ?? ctx.categoryIdByName?.get(dto.category) ?? null,
    categoryName: dto.category,
    tags: dto.tags ?? [],
    tagIds: dto.tag_ids ?? [],
    attributeOptionIds: dto.attribute_option_ids ?? [],
    images,
    priceExVat: effectiveEx,
    price: effectiveEx === null ? null : withVat(effectiveEx, vat),
    compareAtPrice: discountActive && priceEx !== null ? withVat(priceEx, vat) : null,
    recurringMonthly: monthly === null ? null : withVat(monthly, vat),
    recurringYearly: yearly === null ? null : withVat(yearly, vat),
    taxPercentage: vat,
    stock: num(dto.stock),
    maxOne: dto.max_one,
    shippable: dto.shippable,
    digital: Boolean(dto.digital),
    featured: dto.featured,
    isNew: dto.new_product,
    orderNumber: dto.order_number,
    modifiedAt: dto.modified_at ?? null,
  };
}

export function toCatalogCategory(dto: CategorySchema, slot: LanguageSlot): CatalogCategory {
  const name = pickTranslations(dto.translation, 'name');
  const description = pickTranslations(dto.translation, 'description');
  const localizedName = (slot === 'main' ? name.main : name[slot]) || name.main;
  const image = imageKey(dto[`${slot}_image`]) ?? imageKey(dto.main_image);
  return {
    id: dto.id,
    slug: slugify(localizedName) || dto.id,
    name: localizedName,
    description: (slot === 'main' ? description.main : description[slot]) || description.main,
    image,
    color: dto.color,
    icon: dto.icon ?? null,
    orderNumber: dto.order_number ?? 0,
  };
}

/* ------------------------------------------------------------------ back-office entities */

export function toProduct(dto: ProductWithDefaultPrice): Product {
  return {
    id: dto.id,
    shortId: dto.short_id ?? null,
    sku: dto.sku ?? null,
    categoryId: dto.category_id ?? null,
    name: pickTranslations(dto.translation, 'name'),
    descriptionShort: pickTranslations(dto.translation, 'description_short'),
    description: pickTranslations(dto.translation, 'description'),
    priceExVat: num(dto.price),
    recurringMonthlyExVat: num(dto.recurring_price_monthly),
    recurringYearlyExVat: num(dto.recurring_price_yearly),
    discountedPriceExVat: num(dto.discounted_price),
    discountedFrom: dto.discounted_from ?? null,
    discountedTo: dto.discounted_to ?? null,
    taxCategory: asTaxCategory(dto.tax_category),
    stock: num(dto.stock),
    maxOne: dto.max_one,
    shippable: dto.shippable,
    digital: dto.digital ?? null,
    featured: dto.featured,
    isNew: dto.new_product,
    orderNumber: dto.order_number ?? 0,
    images: [dto.image_1, dto.image_2, dto.image_3, dto.image_4, dto.image_5, dto.image_6].map(
      imageKey,
    ),
    modifiedAt: dto.modified_at ?? null,
  };
}

export function fromProductInput(shopId: string, input: ProductInput): ProductCreate {
  const images = Array.from({ length: 6 }, (_, i) => input.images[i] ?? null);
  return {
    shop_id: shopId,
    category_id: input.categoryId,
    price: input.priceExVat,
    recurring_price_monthly: input.recurringMonthlyExVat,
    recurring_price_yearly: input.recurringYearlyExVat,
    discounted_price: input.discountedPriceExVat,
    discounted_from: input.discountedFrom,
    discounted_to: input.discountedTo,
    tax_category: input.taxCategory,
    stock: input.stock,
    sku: input.sku?.trim() || null,
    max_one: input.maxOne,
    shippable: input.shippable,
    digital: input.digital,
    featured: input.featured,
    new_product: input.isNew,
    ...(input.orderNumber !== undefined ? { order_number: input.orderNumber } : {}),
    image_1: images[0],
    image_2: images[1],
    image_3: images[2],
    image_4: images[3],
    image_5: images[4],
    image_6: images[5],
    translation: {
      ...flattenTranslations('name', input.name),
      ...flattenTranslations('description_short', input.descriptionShort),
      ...flattenTranslations('description', input.description),
    } as ProductCreate['translation'],
  };
}

export function toCategory(dto: CategorySchema): Category {
  const images: Category['images'] = {};
  for (const slot of ['main', 'alt1', 'alt2'] as const) {
    const key = imageKey(dto[`${slot}_image`]);
    if (key) images[slot] = key;
  }
  return {
    id: dto.id,
    name: pickTranslations(dto.translation, 'name'),
    description: pickTranslations(dto.translation, 'description'),
    color: dto.color,
    icon: dto.icon ?? null,
    orderNumber: dto.order_number ?? 0,
    images,
  };
}

export function fromCategoryInput(shopId: string, input: CategoryInput): CategoryCreate {
  return {
    shop_id: shopId,
    color: input.color,
    icon: input.icon,
    ...(input.orderNumber !== undefined ? { order_number: input.orderNumber } : {}),
    main_image: input.images.main ?? null,
    alt1_image: input.images.alt1 ?? null,
    alt2_image: input.images.alt2 ?? null,
    translation: {
      ...flattenTranslations('name', input.name),
      ...flattenTranslations('description', input.description),
    } as CategoryCreate['translation'],
  };
}

export function toTag(dto: TagSchema): Tag {
  return { id: dto.id, key: dto.name, name: pickTranslations(dto.translation, 'name') };
}

export function toAttribute(dto: AttributeWithOptionsSchema): Attribute {
  return {
    id: dto.id,
    key: dto.name,
    unit: dto.unit ?? null,
    name: dto.translation ? pickTranslations(dto.translation, 'name') : { main: dto.name },
    options: (dto.options ?? []).map((o) => ({
      id: o.id,
      attributeId: o.attribute_id,
      valueKey: o.value_key,
    })),
  };
}

export function toTranslationFields(field: string, t: Translations) {
  return flattenTranslations(field, t);
}

/* ------------------------------------------------------------------ orders */

function toOrderLine(dto: OrderItem_Output): OrderLine {
  return {
    productId: dto.product_id,
    productName: dto.product_name,
    description: dto.description ?? null,
    quantity: dto.quantity,
    price: round2(dto.price),
    plan: asPlan(dto.plan),
  };
}

export function toOrder(
  dto:
    | OrderSchema
    | (Omit<OrderSchema, 'shop_name' | 'order_info'> & { order_info?: OrderItem_Output[] }),
): Order {
  return {
    id: dto.id,
    number: dto.customer_order_id ?? null,
    status: dto.status ?? 'pending',
    customerEmail: dto.account_name ?? null,
    notes: dto.notes ?? null,
    lines: (dto.order_info ?? []).map(toOrderLine),
    shippingFee: num(dto.shipping_fee_inc_btw),
    total: num(dto.total),
    createdAt: dto.created_at,
    completedAt: dto.completed_at ?? null,
  };
}

export function toOrderQuote(dto: OrderQuoteDto): OrderQuote {
  return {
    lines: dto.order_info.map(toOrderLine),
    subtotal: round2(dto.subtotal),
    shippingFee: round2(dto.shipping_fee_inc_btw ?? 0),
    freeShippingApplied: dto.free_shipping_applied ?? false,
    freeShippingThreshold: num(dto.free_shipping_threshold),
    total: round2(dto.total),
  };
}

/* ------------------------------------------------------------------ revisions, trash, api keys */

const asEntityType = (v: string): RevisionEntityType =>
  v === 'category' || v === 'tag' || v === 'attribute' ? v : 'product';

export function toRevision(dto: RevisionSummary): Revision {
  return {
    id: dto.id,
    entityType: asEntityType(dto.entity_type),
    entityId: dto.entity_id,
    revisionNo: dto.revision_no,
    action: dto.action,
    name: dto.name ?? null,
    createdBy: dto.created_by ?? null,
    createdAt: dto.created_at ?? null,
    source: dto.source,
  };
}

export function toRevisionWithData(dto: RevisionDetail): RevisionWithData {
  return { ...toRevision(dto), data: dto.data };
}

export function toRestoreResult(dto: RestoreReport): RestoreResult {
  return {
    restored: dto.restored,
    newRevisionNo: dto.new_revision_no ?? null,
    skippedFields: dto.skipped_fields ?? [],
    warnings: dto.warnings ?? [],
    unresolved: (dto.unresolved ?? []).map((u) => ({
      kind: u.kind,
      id: u.id ?? null,
      name: u.name ?? null,
    })),
  };
}

export function toTrashItem(dto: TrashItemDto): TrashItem {
  return {
    entityType: asEntityType(dto.entity_type),
    id: dto.id,
    name: dto.name ?? null,
    deletedAt: dto.deleted_at ?? null,
  };
}

export function toApiKey(dto: ApiKeyRead): ApiKey {
  return {
    id: dto.id,
    name: dto.name,
    prefix: dto.prefix,
    createdAt: dto.created_at,
    lastUsedAt: dto.last_used_at ?? null,
    revokedAt: dto.revoked_at ?? null,
  };
}

export function toMintedApiKey(dto: ApiKeyCreated): MintedApiKey {
  return { ...toApiKey(dto), secret: dto.plaintext };
}

/**
 * A category's attribute filter in one language. Only options used by at least one product are
 * kept. Option values have no translations in the backend, so they show their value key.
 */
export function toCatalogFacet(dto: AvailableAttributeSchema, slot: LanguageSlot): CatalogFacet {
  return {
    id: dto.id,
    label: translate(pickTranslations(dto.translation, 'name'), slot) || dto.name,
    unit: dto.unit ?? null,
    options: (dto.options ?? [])
      .filter((o) => o.product_count > 0)
      .map((o) => ({ id: o.id, label: o.value_key, count: o.product_count })),
  };
}
