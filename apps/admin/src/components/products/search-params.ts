import { TAX_CATEGORIES, type ProductListParams, type TaxCategory } from '@shopvirge-ce/core';
import { parseAsFloat, parseAsString, parseAsStringLiteral } from 'nuqs';

/** Product list filters live in the URL, so a filtered list can be bookmarked and shared (BF-02..07). */
export const productFilterParsers = {
  q: parseAsString.withDefault(''),
  sku: parseAsString.withDefault(''),
  category: parseAsString,
  tax: parseAsStringLiteral(TAX_CATEGORIES as readonly TaxCategory[]),
  priceMin: parseAsFloat,
  priceMax: parseAsFloat,
  from: parseAsString,
  to: parseAsString,
};

export function toProductListParams(state: {
  q: string;
  sku: string;
  category: string | null;
  tax: TaxCategory | null;
  priceMin: number | null;
  priceMax: number | null;
  from: string | null;
  to: string | null;
}): ProductListParams {
  const params: ProductListParams = {};
  if (state.q.trim()) params.q = state.q.trim();
  if (state.sku.trim()) params.idOrSku = state.sku.trim();
  if (state.category) params.categoryId = state.category;
  if (state.tax) params.taxCategory = state.tax;
  if (state.priceMin !== null) params.priceMin = state.priceMin;
  if (state.priceMax !== null) params.priceMax = state.priceMax;
  if (state.from) params.modifiedFrom = state.from;
  if (state.to) params.modifiedTo = state.to;
  return params;
}
