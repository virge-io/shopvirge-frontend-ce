import { CATALOG_SORTS, type CatalogSort } from '@shopvirge-ce/core';
import {
  createLoader,
  createSerializer,
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from 'nuqs/server';

/**
 * Catalogue view state lives in the URL (SF-29): shareable, crawlable and back/forward friendly.
 * The same parsers are used on the server (page rendering) and in client components (nuqs hooks).
 */
export const catalogSearchParams = {
  q: parseAsString.withDefault(''),
  category: parseAsArrayOf(parseAsString).withDefault([]),
  tag: parseAsArrayOf(parseAsString).withDefault([]),
  attr: parseAsArrayOf(parseAsString).withDefault([]),
  sort: parseAsStringLiteral(CATALOG_SORTS as unknown as CatalogSort[]).withDefault('relevance'),
  page: parseAsInteger.withDefault(1),
};

export const loadCatalogSearchParams = createLoader(catalogSearchParams);
export const serializeCatalogSearchParams = createSerializer(catalogSearchParams);
