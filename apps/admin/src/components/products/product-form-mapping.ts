import type { Product, ProductInput, Translations } from '@shopvirge-ce/core';
import type { ProductForm } from '@shopvirge-ce/core/schemas';

export const IMAGE_SLOTS = 6;

type FormTranslations = ProductForm['name'];

const toFormText = (t: Translations | undefined): FormTranslations => ({
  main: t?.main ?? '',
  alt1: t?.alt1 ?? '',
  alt2: t?.alt2 ?? '',
});

/** Empty optional languages are left out, so the storefront falls back to the main language. */
export function fromFormText(t: FormTranslations): Translations {
  const out: Translations = { main: t.main.trim() };
  if (t.alt1?.trim()) out.alt1 = t.alt1.trim();
  if (t.alt2?.trim()) out.alt2 = t.alt2.trim();
  return out;
}

/** `2026-03-01T00:00:00Z` → `2026-03-01` for date inputs. */
const toDateInput = (iso: string | null) => (iso ? iso.slice(0, 10) : null);

export function emptyProductForm(): ProductForm {
  return {
    sku: '',
    categoryId: null,
    name: toFormText(undefined),
    descriptionShort: toFormText(undefined),
    description: toFormText(undefined),
    priceExVat: null,
    recurringMonthlyExVat: null,
    recurringYearlyExVat: null,
    discountedPriceExVat: null,
    discountedFrom: null,
    discountedTo: null,
    taxCategory: 'vat_standard',
    stock: null,
    maxOne: false,
    shippable: true,
    digital: null,
    featured: false,
    isNew: false,
    images: Array.from({ length: IMAGE_SLOTS }, () => null),
    tagIds: [],
    attributeOptionIds: [],
  };
}

export function toProductForm(
  product: Product,
  tagIds: string[],
  attributeOptionIds: string[],
): ProductForm {
  return {
    sku: product.sku ?? '',
    categoryId: product.categoryId,
    name: toFormText(product.name),
    descriptionShort: toFormText(product.descriptionShort),
    description: toFormText(product.description),
    priceExVat: product.priceExVat,
    recurringMonthlyExVat: product.recurringMonthlyExVat,
    recurringYearlyExVat: product.recurringYearlyExVat,
    discountedPriceExVat: product.discountedPriceExVat,
    discountedFrom: toDateInput(product.discountedFrom),
    discountedTo: toDateInput(product.discountedTo),
    taxCategory: product.taxCategory,
    stock: product.stock,
    maxOne: product.maxOne,
    shippable: product.shippable,
    digital: product.digital,
    featured: product.featured,
    isNew: product.isNew,
    images: Array.from({ length: IMAGE_SLOTS }, (_, i) => product.images[i] ?? null),
    tagIds,
    attributeOptionIds,
  };
}

/** Form values → API input. Discount dates cover whole days (UTC). Images are compacted to the front. */
export function toProductInput(form: ProductForm): ProductInput {
  const images = form.images.filter((k): k is string => Boolean(k));
  return {
    sku: form.sku.trim() || null,
    categoryId: form.categoryId,
    name: fromFormText(form.name),
    descriptionShort: fromFormText(form.descriptionShort),
    description: fromFormText(form.description),
    priceExVat: form.priceExVat,
    recurringMonthlyExVat: form.recurringMonthlyExVat,
    recurringYearlyExVat: form.recurringYearlyExVat,
    discountedPriceExVat: form.discountedPriceExVat,
    discountedFrom:
      form.discountedPriceExVat !== null && form.discountedFrom
        ? `${form.discountedFrom}T00:00:00Z`
        : null,
    discountedTo:
      form.discountedPriceExVat !== null && form.discountedTo
        ? `${form.discountedTo}T23:59:59Z`
        : null,
    taxCategory: form.taxCategory as ProductInput['taxCategory'],
    stock: form.stock,
    maxOne: form.maxOne,
    shippable: form.shippable,
    digital: form.digital?.trim() || null,
    featured: form.featured,
    isNew: form.isNew,
    images: Array.from({ length: IMAGE_SLOTS }, (_, i) => images[i] ?? null),
  };
}

/**
 * Moves the image in slot `from` to slot `to`, shifting the slots in between (BF-31). Slot 0 is
 * the main image, so `moveImage(images, i, 0)` makes image `i` the main one.
 */
export function moveImage(
  images: readonly (string | null)[],
  from: number,
  to: number,
): (string | null)[] {
  const next = [...images];
  if (from === to || from < 0 || to < 0 || from >= next.length || to >= next.length) return next;
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved ?? null);
  return next;
}
