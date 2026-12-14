import { describe, expect, it } from 'vitest';

import {
  productAttributes,
  queryCatalog,
  resolveProductHandle,
  searchScore,
  tagFacet,
} from '../src/catalog';
import { catalogProduct } from './fixtures';

const products = [
  catalogProduct({
    id: 'a',
    name: 'Apple',
    price: 3,
    categoryId: 'fruit',
    tags: ['red'],
    orderNumber: 2,
  }),
  catalogProduct({
    id: 'b',
    name: 'Banana',
    price: 1,
    categoryId: 'fruit',
    tags: ['yellow'],
    orderNumber: 1,
  }),
  catalogProduct({
    id: 'c',
    name: 'Carrot',
    price: 2,
    categoryId: 'veg',
    tags: ['red'],
    isNew: true,
    orderNumber: 3,
  }),
];

describe('queryCatalog', () => {
  it('filters by category and tag', () => {
    expect(queryCatalog(products, { categoryIds: ['fruit'] }).items.map((p) => p.id)).toEqual([
      'b',
      'a',
    ]);
    expect(queryCatalog(products, { tags: ['red'] }).items.map((p) => p.id)).toEqual(['a', 'c']);
  });

  it('matches tags by their URL slug, case-insensitively', () => {
    const tagged = [
      catalogProduct({ id: 'x', tags: ['Eco Friendly'] }),
      catalogProduct({ id: 'y', tags: ['Sale'] }),
    ];
    expect(queryCatalog(tagged, { tags: ['eco-friendly'] }).items.map((p) => p.id)).toEqual(['x']);
    expect(tagFacet(tagged)).toEqual([
      { value: 'eco-friendly', label: 'Eco Friendly', count: 1 },
      { value: 'sale', label: 'Sale', count: 1 },
    ]);
  });

  it('sorts by price and name', () => {
    expect(queryCatalog(products, { sort: 'price-asc' }).items.map((p) => p.id)).toEqual([
      'b',
      'c',
      'a',
    ]);
    expect(queryCatalog(products, { sort: 'name-desc' }).items.map((p) => p.id)).toEqual([
      'c',
      'b',
      'a',
    ]);
    expect(queryCatalog(products, { sort: 'newest' }).items[0]!.id).toBe('c');
  });

  it('paginates without duplicates and clamps the page', () => {
    const p1 = queryCatalog(products, { pageSize: 2, page: 1, sort: 'name-asc' });
    const p2 = queryCatalog(products, { pageSize: 2, page: 2, sort: 'name-asc' });
    expect(p1.pageCount).toBe(2);
    expect([...p1.items, ...p2.items].map((p) => p.id)).toEqual(['a', 'b', 'c']);
    expect(queryCatalog(products, { pageSize: 2, page: 99 }).page).toBe(2);
  });

  it('searches with accents and requires all terms', () => {
    expect(searchScore(catalogProduct({ name: 'Crème brûlée' }), 'creme')).toBeGreaterThan(0);
    expect(queryCatalog(products, { q: 'apple red' }).items.map((p) => p.id)).toEqual(['a']);
    expect(queryCatalog(products, { q: 'kiwi' }).total).toBe(0);
  });
});

describe('resolveProductHandle', () => {
  const en = [catalogProduct({ id: 'p1', handle: 'storm-jacket', slug: 'storm-jacket' })];
  const nl = [catalogProduct({ id: 'p1', handle: 'stormjas', slug: 'stormjas' })];

  it('finds a handle of the current language', () => {
    expect(resolveProductHandle(nl, [en], 'stormjas')).toEqual({ product: nl[0], redirect: false });
  });

  it('maps a handle from another language to the localized product', () => {
    expect(resolveProductHandle(nl, [en], 'storm-jacket')).toEqual({
      product: nl[0],
      redirect: true,
    });
  });

  it('returns null when no language knows the handle', () => {
    expect(resolveProductHandle(nl, [en], 'unknown')).toBeNull();
  });

  it('returns null when the product is not in the current language', () => {
    expect(resolveProductHandle([], [en], 'storm-jacket')).toBeNull();
  });
});

describe('productAttributes', () => {
  const facets = [
    {
      id: 'size',
      label: 'Maat',
      unit: null,
      options: [
        { id: 's', label: 'S', count: 2 },
        { id: 'm', label: 'M', count: 1 },
      ],
    },
    { id: 'weight', label: 'Gewicht', unit: 'g', options: [{ id: 'w1', label: '350', count: 1 }] },
    { id: 'colour', label: 'Kleur', unit: null, options: [{ id: 'red', label: 'Rood', count: 3 }] },
  ];

  it('labels the selected options per attribute, in facet order', () => {
    expect(productAttributes({ attributeOptionIds: ['w1', 'm', 's', 'gone'] }, facets)).toEqual([
      { id: 'size', label: 'Maat', unit: null, values: ['S', 'M'] },
      { id: 'weight', label: 'Gewicht', unit: 'g', values: ['350'] },
    ]);
  });

  it('is empty without assigned options', () => {
    expect(productAttributes({ attributeOptionIds: [] }, facets)).toEqual([]);
  });
});
