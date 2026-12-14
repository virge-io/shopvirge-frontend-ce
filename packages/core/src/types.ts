/**
 * Domain model of ShopVirge Community Edition.
 *
 * These types are what the apps work with. They are deliberately decoupled from the
 * generated DTOs of `@shopvirge/shopvirge-client`; see `mappers.ts` for the translation.
 */

/** The backend stores up to three content languages per shop in fixed "slots". */
export type LanguageSlot = 'main' | 'alt1' | 'alt2';
export const LANGUAGE_SLOTS: readonly LanguageSlot[] = ['main', 'alt1', 'alt2'] as const;

/** ISO 639-1 language code, e.g. `en`, `nl`. Used in URLs (`/en/...`). */
export type Locale = string;

/** A text value per language slot. `main` is always present. */
export type Translations = { main: string } & Partial<
  Record<Exclude<LanguageSlot, 'main'>, string>
>;

export interface ShopLanguage {
  slot: LanguageSlot;
  locale: Locale;
  /** Human readable name as configured in the shop, e.g. "Nederlands". */
  name: string;
}

export type TaxCategory =
  'vat_standard' | 'vat_lower_1' | 'vat_lower_2' | 'vat_lower_3' | 'vat_special' | 'vat_zero';
export const TAX_CATEGORIES: readonly TaxCategory[] = [
  'vat_standard',
  'vat_lower_1',
  'vat_lower_2',
  'vat_lower_3',
  'vat_special',
  'vat_zero',
] as const;

/** VAT percentages per tax category, e.g. `{ vat_standard: 21, ... }`. */
export type VatRates = Record<TaxCategory, number>;

export type PricePlan = 'onetime' | 'monthly' | 'yearly';

/** Amounts are plain numbers in the shop currency (EUR); `Money` documents intent. */
export type Money = number;

/* ------------------------------------------------------------------ catalogue (storefront view) */

/** A product as shown in the storefront: already localized to one language. */
export interface CatalogProduct {
  id: string;
  /** Stable, human friendly identifier used in URLs: SKU, short id or id. */
  handle: string;
  sku: string | null;
  slug: string;
  name: string;
  descriptionShort: string;
  description: string;
  categoryId: string | null;
  categoryName: string;
  tags: string[];
  tagIds: string[];
  attributeOptionIds: string[];
  images: string[];
  /** Unit price excluding VAT. */
  priceExVat: Money | null;
  /** Unit price including VAT; discounts already applied when active. */
  price: Money | null;
  /** Regular price incl. VAT when a discount is active, otherwise `null`. */
  compareAtPrice: Money | null;
  recurringMonthly: Money | null;
  recurringYearly: Money | null;
  taxPercentage: number;
  stock: number | null;
  maxOne: boolean;
  shippable: boolean;
  digital: boolean;
  featured: boolean;
  isNew: boolean;
  orderNumber: number;
  modifiedAt: string | null;
}

export interface CatalogCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string | null;
  color: string;
  icon: string | null;
  orderNumber: number;
}

export interface CatalogFacetOption {
  id: string;
  label: string;
  count: number;
}

export interface CatalogFacet {
  id: string;
  label: string;
  unit: string | null;
  options: CatalogFacetOption[];
}

export type CatalogSort =
  'relevance' | 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc' | 'newest';

export interface CatalogQuery {
  q?: string;
  categoryIds?: string[];
  tags?: string[];
  attributeOptionIds?: string[];
  sort?: CatalogSort;
  page?: number;
  pageSize?: number;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

/* ------------------------------------------------------------------ back-office entities */

export interface Product {
  id: string;
  shortId: string | null;
  sku: string | null;
  categoryId: string | null;
  name: Translations;
  descriptionShort: Translations;
  description: Translations;
  priceExVat: Money | null;
  recurringMonthlyExVat: Money | null;
  recurringYearlyExVat: Money | null;
  discountedPriceExVat: Money | null;
  discountedFrom: string | null;
  discountedTo: string | null;
  taxCategory: TaxCategory;
  stock: number | null;
  maxOne: boolean;
  shippable: boolean;
  digital: string | null;
  featured: boolean;
  isNew: boolean;
  orderNumber: number;
  /** Up to six image keys/URLs, in display order. `null` for empty slots. */
  images: (string | null)[];
  modifiedAt: string | null;
}

export type ProductInput = Omit<Product, 'id' | 'shortId' | 'modifiedAt' | 'orderNumber'> & {
  orderNumber?: number;
};

export interface Category {
  id: string;
  name: Translations;
  description: Translations;
  color: string;
  icon: string | null;
  orderNumber: number;
  images: Partial<Record<LanguageSlot, string>>;
}

export type CategoryInput = Omit<Category, 'id' | 'orderNumber'> & { orderNumber?: number };

export interface Tag {
  id: string;
  key: string;
  name: Translations;
}

export type TagInput = Omit<Tag, 'id'>;

export interface AttributeOption {
  id: string;
  attributeId: string;
  valueKey: string;
}

export interface Attribute {
  id: string;
  key: string;
  unit: string | null;
  name: Translations;
  options: AttributeOption[];
}

export type AttributeInput = Omit<Attribute, 'id' | 'options'>;

export type OrderStatus = 'pending' | 'complete' | 'cancelled' | (string & {});

export interface OrderLine {
  productId: string;
  productName: string;
  description: string | null;
  quantity: number;
  /** Unit price including VAT as charged. */
  price: Money;
  plan: PricePlan;
}

export interface Order {
  id: string;
  number: number | null;
  status: OrderStatus;
  customerEmail: string | null;
  notes: string | null;
  lines: OrderLine[];
  shippingFee: Money | null;
  total: Money | null;
  createdAt: string;
  completedAt: string | null;
}

export interface OrderQuote {
  lines: OrderLine[];
  subtotal: Money;
  shippingFee: Money;
  freeShippingApplied: boolean;
  freeShippingThreshold: Money | null;
  total: Money;
}

export type RevisionAction =
  'create' | 'update' | 'delete' | 'restore' | 'baseline' | (string & {});
export type RevisionEntityType = 'product' | 'category' | 'tag' | 'attribute';

export interface Revision {
  id: string;
  entityType: RevisionEntityType;
  entityId: string;
  revisionNo: number;
  action: RevisionAction;
  name: string | null;
  createdBy: string | null;
  createdAt: string | null;
  source: string;
}

export interface RevisionWithData extends Revision {
  data: Record<string, unknown>;
}

export interface RestoreResult {
  restored: boolean;
  newRevisionNo: number | null;
  skippedFields: string[];
  warnings: string[];
  unresolved: { kind: string; id: string | null; name: string | null }[];
}

export interface TrashItem {
  entityType: RevisionEntityType;
  id: string;
  name: string | null;
  deletedAt: string | null;
}

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

export interface MintedApiKey extends ApiKey {
  /** Plaintext secret; only available once, right after minting. */
  secret: string;
}

/* ------------------------------------------------------------------ shop configuration */

export interface ShopToggles {
  showNewProducts: boolean;
  showFeaturedProducts: boolean;
  showCategories: boolean;
  showShopName: boolean;
  showNavCategories: boolean;
  alt1Enabled: boolean;
  alt2Enabled: boolean;
  stockEnabled: boolean;
  attributesForCategories: boolean;
  forceUniqueProductNames: boolean;
}

export interface ShippingSettings {
  enabled: boolean;
  fixedFee: Money;
  freeAboveEnabled: boolean;
  freeAboveAmount: Money;
}

export interface ShopContact {
  company: string;
  email: string;
  phone: string;
  address: string;
  zipCode: string;
  city: string;
  website: string | null;
  socials: Partial<Record<'twitter' | 'facebook' | 'instagram' | 'linkedin' | 'tiktok', string>>;
}

export interface StaticTexts {
  about: string;
  terms: string;
  privacyPolicy: string;
  returnPolicy: string;
}

/** Storefront-facing shop settings, resolved from the backend configuration. */
export interface ShopSettings {
  name: string;
  logo: string | null;
  banners: Partial<Record<LanguageSlot, string>>;
  languages: ShopLanguage[];
  defaultLocale: Locale;
  toggles: ShopToggles;
  shipping: ShippingSettings;
  contact: ShopContact;
  staticTexts: Partial<Record<LanguageSlot, StaticTexts>>;
  googleAnalyticsId: string | null;
  stripePublicKey: string | null;
}
