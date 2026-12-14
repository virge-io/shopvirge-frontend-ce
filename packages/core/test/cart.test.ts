import { describe, expect, it } from 'vitest';

import {
  addLine,
  cartItemCount,
  hasMixedPlans,
  maxQuantity,
  priceCart,
  setQuantity,
} from '../src/cart';
import { estimateShipping } from '../src/shipping';
import { catalogProduct } from './fixtures';

const limits = { stockEnabled: true };

describe('cart', () => {
  it('adds, increments and clamps to stock', () => {
    const p = catalogProduct({ id: 'x', stock: 3 });
    let lines = addLine([], p, 2, 'onetime', limits);
    lines = addLine(lines, p, 5, 'onetime', limits);
    expect(lines).toEqual([{ productId: 'x', quantity: 3, plan: 'onetime' }]);
    expect(cartItemCount(lines)).toBe(3);
  });

  it('enforces max one', () => {
    const p = catalogProduct({ id: 'x', maxOne: true });
    expect(addLine([], p, 4, 'onetime', { stockEnabled: false })[0]!.quantity).toBe(1);
  });

  it('applies both max one and stock (SF-10, SF-17)', () => {
    const soldOut = catalogProduct({ id: 'x', maxOne: true, stock: 0 });
    expect(maxQuantity(soldOut, limits)).toBe(0);
    expect(maxQuantity(soldOut, { stockEnabled: false })).toBe(1);
    expect(maxQuantity(catalogProduct({ maxOne: true, stock: 5 }), limits)).toBe(1);
    expect(addLine([], soldOut, 1, 'onetime', limits)).toEqual([]);
    // A line already in the cart is dropped, not kept at quantity 0.
    expect(
      addLine([{ productId: 'x', quantity: 1, plan: 'onetime' }], soldOut, 1, 'onetime', limits),
    ).toEqual([]);
    const priced = priceCart([{ productId: 'x', quantity: 1, plan: 'onetime' }], [soldOut], limits);
    expect(priced.lines).toEqual([]);
    expect(priced.removed).toEqual([{ productId: 'x', quantity: 1, plan: 'onetime' }]);
  });

  it('removes a line when quantity drops to zero', () => {
    expect(
      setQuantity([{ productId: 'x', quantity: 2, plan: 'onetime' }], 'x', 'onetime', 0),
    ).toEqual([]);
  });

  it('prices lines and reports products that disappeared', () => {
    const result = priceCart(
      [
        { productId: 'a', quantity: 2, plan: 'onetime' },
        { productId: 'gone', quantity: 1, plan: 'onetime' },
      ],
      [catalogProduct({ id: 'a', price: 12.1 })],
      limits,
    );
    expect(result.subtotal).toBe(24.2);
    expect(result.removed.map((l) => l.productId)).toEqual(['gone']);
  });

  it('detects mixed plans', () => {
    expect(
      hasMixedPlans([
        { productId: 'a', quantity: 1, plan: 'onetime' },
        { productId: 'b', quantity: 1, plan: 'monthly' },
      ]),
    ).toBe(true);
  });
});

describe('estimateShipping', () => {
  const settings = { enabled: true, fixedFee: 4.95, freeAboveEnabled: true, freeAboveAmount: 50 };
  it('charges the fixed fee below the threshold', () => {
    expect(estimateShipping(20, true, settings)).toEqual({
      fee: 4.95,
      freeApplied: false,
      threshold: 50,
    });
  });
  it('is free above the threshold or without shippable items', () => {
    expect(estimateShipping(60, true, settings).freeApplied).toBe(true);
    expect(estimateShipping(20, false, settings).fee).toBe(0);
  });
});
