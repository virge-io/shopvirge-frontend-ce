import { type Product, ShopApiError, type ShopConfiguration } from '@shopvirge-ce/core';
import { productFormSchema, shopConfigSchema } from '@shopvirge-ce/core/schemas';
import { describe, expect, it } from 'vitest';

import {
  emptyProductForm,
  fromFormText,
  moveImage,
  toProductForm,
  toProductInput,
} from '../src/components/products/product-form-mapping';
import {
  duplicateProductName,
  fromConfigForm,
  toConfigForm,
} from '../src/components/settings/settings-mapping';

const product: Product = {
  id: 'p1',
  shortId: 'abc123',
  sku: 'TENT-2',
  categoryId: 'c1',
  name: { main: 'Tent', alt1: 'Tent NL' },
  descriptionShort: { main: 'Light' },
  description: { main: 'A light tent' },
  priceExVat: 100,
  recurringMonthlyExVat: null,
  recurringYearlyExVat: null,
  discountedPriceExVat: 80,
  discountedFrom: '2026-03-01T00:00:00Z',
  discountedTo: '2026-03-31T23:59:59Z',
  taxCategory: 'vat_standard',
  stock: 4,
  maxOne: false,
  shippable: true,
  digital: null,
  featured: true,
  isNew: false,
  orderNumber: 3,
  images: ['a.png', null, 'c.png'],
  modifiedAt: '2026-01-01T00:00:00Z',
} as Product;

describe('product form mapping', () => {
  it('produces a form the schema accepts, padded to six images', () => {
    const form = toProductForm(product, ['t1'], ['o1']);
    expect(form.images).toHaveLength(6);
    expect(form.name).toEqual({ main: 'Tent', alt1: 'Tent NL', alt2: '' });
    expect(form.discountedFrom).toBe('2026-03-01');
    expect(productFormSchema.safeParse(form).success).toBe(true);
  });

  it('round-trips to API input, compacting images and dropping empty languages', () => {
    const input = toProductInput(toProductForm(product, [], []));
    expect(input.images).toEqual(['a.png', 'c.png', null, null, null, null]);
    expect(input.name).toEqual({ main: 'Tent', alt1: 'Tent NL' });
    expect(input.discountedFrom).toBe('2026-03-01T00:00:00Z');
    expect(input.discountedTo).toBe('2026-03-31T23:59:59Z');
    expect(input.sku).toBe('TENT-2');
  });

  it('clears discount dates without a discounted price', () => {
    const form = { ...toProductForm(product, [], []), discountedPriceExVat: null };
    expect(toProductInput(form)).toMatchObject({ discountedFrom: null, discountedTo: null });
  });

  it('turns empty optional text into null', () => {
    const input = toProductInput({
      ...emptyProductForm(),
      name: { main: ' Mug ', alt1: ' ', alt2: '' },
      sku: '  ',
      digital: ' ',
    });
    expect(input).toMatchObject({ sku: null, digital: null, name: { main: 'Mug' } });
  });

  it('trims translations', () =>
    expect(fromFormText({ main: ' a ', alt1: '', alt2: ' b ' })).toEqual({ main: 'a', alt2: 'b' }));
});

const config = {
  short_shop_name: 'Virge',
  logo: 'logo.png',
  main_banner: 'banner.png',
  google_analytics_id: null,
  languages: {
    main: {
      language_name: 'English',
      menu_items: { about: 'About' },
      static_texts: { about: 'Hi', terms: 'T', privacy_policy: 'P', return_policy: 'R' },
    },
    alt1: { language_name: 'Dutch', menu_items: {}, static_texts: { about: 'Hoi' } },
  },
  contact: {
    company: 'Virge',
    email: 'shop@example.com',
    phone: '',
    address: '',
    zip_code: '',
    city: '',
    instagram: null,
  },
  toggles: { show_new_products: true, language_alt1_enabled: true, some_future_toggle: true },
  shipping: {
    enabled: true,
    method: 'fixed',
    fixed_fee: 5,
    vat_calculation_enabled: false,
    free_shipping_above_enabled: false,
    free_shipping_above_amount: 0,
  },
  future_field: { keep: 1 },
} as unknown as ShopConfiguration;

describe('settings mapping', () => {
  it('fills every field and merges menu items into extra languages', () => {
    const form = toConfigForm(config);
    expect(form.languages.alt1?.static_texts).toEqual({
      about: 'Hoi',
      terms: '',
      privacy_policy: '',
      return_policy: '',
    });
    expect(form.languages.alt1?.menu_items).toEqual({ about: 'About' });
    expect(form.languages.alt2).toBeNull();
    expect(form.toggles.show_featured_products).toBe(false);
    expect(shopConfigSchema.safeParse(form).success).toBe(true);
  });

  it('keeps fields the form does not edit', () => {
    const out = fromConfigForm(toConfigForm(config), config) as unknown as Record<string, unknown>;
    expect(out.future_field).toEqual({ keep: 1 });
    expect((out.toggles as Record<string, boolean>).some_future_toggle).toBe(true);
    expect(out.google_analytics_id).toBeNull();
    expect((out.contact as Record<string, unknown>).instagram).toBeNull();
  });

  it('keeps a disabled language block instead of deleting its texts', () => {
    const form = toConfigForm(config);
    form.toggles.language_alt1_enabled = false;
    form.languages.alt1 = null;
    const out = fromConfigForm(form, config);
    expect(out.languages.alt1).toEqual(config.languages.alt1);
  });
});

describe('duplicateProductName', () => {
  it('reads the duplicate name from the backend 409', () => {
    const error = new ShopApiError(
      "Cannot enable force_unique_product_names: duplicate product name 'Merino Tee' exists in this shop.",
      409,
    );
    expect(duplicateProductName(error)).toBe('Merino Tee');
  });

  it('ignores other errors', () => {
    expect(duplicateProductName(new ShopApiError('Conflict', 409))).toBeNull();
    expect(duplicateProductName(new ShopApiError("duplicate product name 'x'", 400))).toBeNull();
    expect(duplicateProductName(new Error('boom'))).toBeNull();
    expect(duplicateProductName(null)).toBeNull();
  });
});

describe('moveImage', () => {
  const images = ['a', 'b', 'c', null, null, null];

  it('makes an image the main image and shifts the others', () => {
    expect(moveImage(images, 2, 0)).toEqual(['c', 'a', 'b', null, null, null]);
  });

  it('moves an image one slot left or right', () => {
    expect(moveImage(images, 1, 0)).toEqual(['b', 'a', 'c', null, null, null]);
    expect(moveImage(images, 1, 2)).toEqual(['a', 'c', 'b', null, null, null]);
  });

  it('ignores moves outside the slots', () => {
    expect(moveImage(images, 0, -1)).toEqual(images);
    expect(moveImage(images, 5, 6)).toEqual(images);
  });
});
