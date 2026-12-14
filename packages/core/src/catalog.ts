import { slugify } from './slug';
import type { CatalogFacet, CatalogProduct, CatalogQuery, CatalogSort, Page } from './types';

export const DEFAULT_PAGE_SIZE = 24;
export const CATALOG_SORTS: readonly CatalogSort[] = [
  'relevance',
  'name-asc',
  'name-desc',
  'price-asc',
  'price-desc',
  'newest',
] as const;

const normalize = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Search relevance: SKU > name > category > tags > descriptions. 0 = no match. */
export function searchScore(product: CatalogProduct, q: string): number {
  const terms = normalize(q).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return 1;
  let score = 0;
  for (const term of terms) {
    let termScore = 0;
    if (product.sku && normalize(product.sku) === term) termScore = Math.max(termScore, 100);
    if (normalize(product.name).includes(term)) termScore = Math.max(termScore, 50);
    if (normalize(product.categoryName).includes(term)) termScore = Math.max(termScore, 20);
    if (product.tags.some((t) => normalize(t).includes(term))) termScore = Math.max(termScore, 15);
    if (normalize(product.descriptionShort).includes(term)) termScore = Math.max(termScore, 10);
    if (normalize(product.description).includes(term)) termScore = Math.max(termScore, 5);
    if (termScore === 0) return 0; // every term must match
    score += termScore;
  }
  return score;
}

const byName = (a: CatalogProduct, b: CatalogProduct) => a.name.localeCompare(b.name);
const priceOf = (p: CatalogProduct) => p.price ?? Number.POSITIVE_INFINITY;

function sortProducts(
  items: CatalogProduct[],
  sort: CatalogSort,
  scores: Map<string, number>,
): CatalogProduct[] {
  const sorted = [...items];
  switch (sort) {
    case 'name-asc':
      return sorted.sort(byName);
    case 'name-desc':
      return sorted.sort((a, b) => byName(b, a));
    case 'price-asc':
      return sorted.sort((a, b) => priceOf(a) - priceOf(b) || byName(a, b));
    case 'price-desc':
      return sorted.sort((a, b) => priceOf(b) - priceOf(a) || byName(a, b));
    case 'newest':
      return sorted.sort(
        (a, b) =>
          Number(b.isNew) - Number(a.isNew) ||
          (b.modifiedAt ?? '').localeCompare(a.modifiedAt ?? '') ||
          byName(a, b),
      );
    case 'relevance':
    default:
      return sorted.sort(
        (a, b) =>
          (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) || a.orderNumber - b.orderNumber,
      );
  }
}

/** Applies search, filters, sorting and pagination to a localized catalogue. Pure and deterministic. */
export function queryCatalog(
  products: readonly CatalogProduct[],
  query: CatalogQuery = {},
): Page<CatalogProduct> {
  const { q, categoryIds, tags, attributeOptionIds, sort = 'relevance' } = query;
  const pageSize = Math.max(1, query.pageSize ?? DEFAULT_PAGE_SIZE);
  const scores = new Map<string, number>();

  const filtered = products.filter((p) => {
    if (categoryIds?.length && (!p.categoryId || !categoryIds.includes(p.categoryId))) return false;
    if (tags?.length) {
      const slugs = p.tags.map(slugify);
      if (!tags.every((t) => slugs.includes(slugify(t)) || p.tagIds.includes(t))) return false;
    }
    if (
      attributeOptionIds?.length &&
      !attributeOptionIds.every((o) => p.attributeOptionIds.includes(o))
    )
      return false;
    if (q) {
      const score = searchScore(p, q);
      if (score === 0) return false;
      scores.set(p.id, score);
    }
    return true;
  });

  const sorted = sortProducts(filtered, sort, scores);
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const page = Math.min(Math.max(1, query.page ?? 1), pageCount);
  const start = (page - 1) * pageSize;
  return {
    items: sorted.slice(start, start + pageSize),
    total: sorted.length,
    page,
    pageSize,
    pageCount,
  };
}

/** Distinct tags present in a set of products, with counts. `value` is the slug used in URLs (`?tag=eco`). */
export function tagFacet(
  products: readonly CatalogProduct[],
): { value: string; label: string; count: number }[] {
  const tags = new Map<string, { value: string; label: string; count: number }>();
  for (const p of products) {
    for (const label of p.tags) {
      const value = slugify(label);
      const entry = tags.get(value) ?? { value, label, count: 0 };
      entry.count += 1;
      tags.set(value, entry);
    }
  }
  return [...tags.values()].sort((a, b) => a.label.localeCompare(b.label));
}

/** Finds a product by its URL handle, id or SKU in one language's catalogue. */
export function findByHandle(
  catalog: readonly CatalogProduct[],
  handle: string,
): CatalogProduct | null {
  return catalog.find((p) => p.handle === handle || p.id === handle || p.sku === handle) ?? null;
}

/**
 * Resolves a product handle for one language (SF-31). Handles can differ per language (with unique
 * product names they derive from the localized name), so a handle from another language, for
 * example after switching language, is matched there and mapped back by product id.
 * `redirect` is true when the handle belongs to another language.
 */
export function resolveProductHandle(
  local: readonly CatalogProduct[],
  others: readonly (readonly CatalogProduct[])[],
  handle: string,
): { product: CatalogProduct; redirect: boolean } | null {
  const direct = findByHandle(local, handle);
  if (direct) return { product: direct, redirect: false };
  for (const catalog of others) {
    const other = findByHandle(catalog, handle);
    const match = other && local.find((p) => p.id === other.id);
    if (match) return { product: match, redirect: true };
  }
  return null;
}

export interface ProductAttribute {
  id: string;
  label: string;
  unit: string | null;
  values: string[];
}

/**
 * Labels a product's attribute values (SF-07): its option ids resolved against the facets of its
 * category, in facet order. Options that no facet knows are left out.
 */
export function productAttributes(
  product: Pick<CatalogProduct, 'attributeOptionIds'>,
  facets: readonly CatalogFacet[],
): ProductAttribute[] {
  const selected = new Set(product.attributeOptionIds);
  return facets
    .map((f) => ({
      id: f.id,
      label: f.label,
      unit: f.unit,
      values: f.options.filter((o) => selected.has(o.id)).map((o) => o.label),
    }))
    .filter((a) => a.values.length > 0);
}
