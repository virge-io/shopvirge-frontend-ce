import { describe, expect, it } from 'vitest';

import {
  fromProductInput,
  toCatalogFacet,
  toCatalogProduct,
  toProduct,
  toShopLanguages,
} from '../src/mappers';
import { productDto } from './fixtures';

describe('toCatalogProduct', () => {
  it('computes gross prices and handle', () => {
    const p = toCatalogProduct(productDto());
    expect(p.price).toBe(121);
    expect(p.priceExVat).toBe(100);
    expect(p.handle).toBe('SKU-1');
    expect(p.slug).toBe('running-shoe');
    expect(p.images).toEqual(['shop/shoe.jpg']);
    expect(p.compareAtPrice).toBeNull();
  });

  it('applies an active discount and keeps the regular price as compare-at', () => {
    const p = toCatalogProduct(
      productDto({ discounted_price: 80, discounted_from: '2020-01-01', discounted_to: null }),
    );
    expect(p.price).toBe(96.8);
    expect(p.compareAtPrice).toBe(121);
  });

  it('ignores an expired discount', () => {
    const p = toCatalogProduct(productDto({ discounted_price: 80, discounted_to: '2020-01-01' }));
    expect(p.price).toBe(121);
  });

  it('falls back to category name lookup on older backends', () => {
    const p = toCatalogProduct(productDto(), { categoryIdByName: new Map([['Shoes', 'c-9']]) });
    expect(p.categoryId).toBe('c-9');
    expect(toCatalogProduct(productDto({ category_id: 'c-1' })).categoryId).toBe('c-1');
  });

  it('falls back to short id when there is no SKU', () => {
    expect(toCatalogProduct(productDto({ sku: null })).handle).toBe('abc123');
  });
});

describe('toShopLanguages', () => {
  const lang = (language_name: string) => ({
    language_name,
    menu_items: {} as never,
    static_texts: { about: '', terms: '', privacy_policy: '', return_policy: '' },
  });

  it('maps enabled slots to ISO codes', () => {
    const langs = toShopLanguages({
      languages: { main: lang('English'), alt1: lang('Nederlands'), alt2: lang('German') },
      toggles: { language_alt1_enabled: true, language_alt2_enabled: false },
    } as never);
    expect(langs.map((l) => [l.slot, l.locale])).toEqual([
      ['main', 'en'],
      ['alt1', 'nl'],
    ]);
  });
});

describe('product round trip', () => {
  it('maps translations to slot fields and back', () => {
    const dto = {
      ...productDto(),
      shop_id: 's1',
      category_id: 'c1',
      translation: {
        main_name: 'Shoe',
        main_description: 'Long',
        main_description_short: 'Short',
        alt1_name: 'Schoen',
        alt1_description: null,
        alt1_description_short: null,
      },
    };
    const product = toProduct(dto as never);
    expect(product.name).toEqual({ main: 'Shoe', alt1: 'Schoen' });
    const create = fromProductInput('s1', { ...product });
    expect(create.translation.main_name).toBe('Shoe');
    expect(create.translation.alt1_name).toBe('Schoen');
    expect(create.translation.alt2_name).toBeNull();
    expect(create.image_1).toBe('shop/shoe.jpg');
  });
});

describe('toCatalogFacet', () => {
  const dto = {
    id: 'size',
    name: 'size',
    unit: null,
    translation: { main_name: 'Size', alt1_name: 'Maat', alt2_name: null },
    options: [
      { id: 's', value_key: 'S', product_count: 2 },
      { id: 'xl', value_key: 'XL', product_count: 0 },
    ],
  };

  it('labels the attribute in the requested language and drops unused options', () => {
    expect(toCatalogFacet(dto, 'alt1')).toEqual({
      id: 'size',
      label: 'Maat',
      unit: null,
      options: [{ id: 's', label: 'S', count: 2 }],
    });
  });

  it('falls back to the main name, then the key', () => {
    expect(toCatalogFacet(dto, 'alt2').label).toBe('Size');
    expect(toCatalogFacet({ ...dto, translation: null }, 'alt1').label).toBe('size');
  });
});
