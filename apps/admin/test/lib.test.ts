import { describe, expect, it } from 'vitest';

import { canManageShop } from '../src/lib/access';
import { isAllowedBackendPath } from '../src/lib/proxy-policy';
import { tagsForMutation } from '../src/lib/revalidate';
import { safeCallbackUrl } from '../src/lib/safe-redirect';

const SHOP = '51799a20-6a7c-4867-9545-fed56051a203';
const OTHER = '00000000-0000-4000-8000-000000000000';

describe('isAllowedBackendPath', () => {
  it.each([
    `shops/${SHOP}`,
    `shops/${SHOP}/products/`,
    `/shops/${SHOP}/categories/abc/move`,
    `shops/config/${SHOP}`,
    `orders/${OTHER}`,
    `orders/shop/${SHOP}/pending`,
  ])('allows %s', (path) => expect(isAllowedBackendPath(path, SHOP)).toBe(true));

  it.each([
    'shops/',
    `shops/${OTHER}/products/`,
    `shops/config/${OTHER}`,
    `shops/${SHOP}/../${OTHER}/products`,
    `shops/${SHOP}//products`,
    `shops/${SHOP}extra/products`,
    'orders/',
    `orders/shop/${OTHER}/pending`,
    'users/me',
    'health',
  ])('refuses %s', (path) => expect(isAllowedBackendPath(path, SHOP)).toBe(false));

  it('compares the shop id case-insensitively', () => {
    expect(isAllowedBackendPath(`shops/${SHOP.toUpperCase()}/tags`, SHOP)).toBe(true);
  });
});

describe('tagsForMutation', () => {
  it('ignores reads', () => expect(tagsForMutation('GET', `shops/${SHOP}/products/`)).toEqual([]));
  it('maps config to settings', () =>
    expect(tagsForMutation('PUT', `shops/config/${SHOP}`)).toEqual(['settings']));
  it('maps categories', () =>
    expect(tagsForMutation('POST', `shops/${SHOP}/categories/`)).toEqual([
      'categories',
      'catalog',
    ]));
  it('maps products', () =>
    expect(tagsForMutation('DELETE', `shops/${SHOP}/products/x`)).toEqual([
      'catalog',
      'categories',
    ]));
  it('maps orders to catalog (stock)', () =>
    expect(tagsForMutation('PATCH', `orders/${OTHER}`)).toEqual(['catalog']));
  it('skips api keys and images', () => {
    expect(tagsForMutation('POST', `shops/${SHOP}/api-keys`)).toEqual([]);
    expect(tagsForMutation('POST', `shops/${SHOP}/images/upload`)).toEqual([]);
  });
});

describe('canManageShop', () => {
  it('accepts admins and shop members', () => {
    expect(canManageShop(['Admins'], SHOP)).toBe(true);
    expect(canManageShop(['admins'], SHOP)).toBe(true);
    expect(canManageShop([SHOP], SHOP)).toBe(true);
  });
  it('refuses others', () => {
    expect(canManageShop(undefined, SHOP)).toBe(false);
    expect(canManageShop([], SHOP)).toBe(false);
    expect(canManageShop([OTHER, 'editors'], SHOP)).toBe(false);
  });
});

describe('safeCallbackUrl', () => {
  it('keeps relative paths', () =>
    expect(safeCallbackUrl('/products?q=tent')).toBe('/products?q=tent'));
  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/login?x=1',
    '',
    undefined,
  ])('rejects %s', (v) => expect(safeCallbackUrl(v)).toBe('/'));
  it('takes the first of repeated params', () =>
    expect(safeCallbackUrl(['/orders', '//x'])).toBe('/orders'));
});
