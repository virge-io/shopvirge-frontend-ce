'use client';

import { useEffect } from 'react';

import { useCart } from '@/stores/cart';

/** Empties the persisted cart once an order is paid. */
export function ClearCart() {
  useEffect(() => {
    useCart.getState().clear();
  }, []);
  return null;
}
