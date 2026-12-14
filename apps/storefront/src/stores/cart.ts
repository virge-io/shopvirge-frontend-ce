'use client';

import {
  addLine,
  cartItemCount,
  setQuantity,
  type CartLine,
  type PricePlan,
} from '@shopvirge-ce/core';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Client-only state (SF-18, SF-29): the cart lives in localStorage and only stores product
 * references. Prices are always re-fetched from the backend.
 */
interface CartState {
  lines: CartLine[];
  add(
    product: { id: string; maxOne: boolean; stock: number | null },
    quantity: number,
    plan: PricePlan,
    stockEnabled: boolean,
  ): void;
  setQuantity(productId: string, plan: PricePlan, quantity: number): void;
  remove(productId: string, plan: PricePlan): void;
  replace(lines: CartLine[]): void;
  clear(): void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (product, quantity, plan, stockEnabled) =>
        set((s) => ({ lines: addLine(s.lines, product, quantity, plan, { stockEnabled }) })),
      setQuantity: (productId, plan, quantity) =>
        set((s) => ({ lines: setQuantity(s.lines, productId, plan, quantity) })),
      remove: (productId, plan) =>
        set((s) => ({ lines: setQuantity(s.lines, productId, plan, 0) })),
      replace: (lines) => set({ lines }),
      clear: () => set({ lines: [] }),
    }),
    { name: 'shopvirge-cart', version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

/** True after the persisted cart has been rehydrated; avoids SSR/client mismatches. */
export function useCartHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useCart.persist.onFinishHydration(onChange),
    () => useCart.persist.hasHydrated(),
    () => false,
  );
}

export const useCartCount = () => useCart((s) => cartItemCount(s.lines));
