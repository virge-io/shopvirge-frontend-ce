'use client';

import { Button } from '@shopvirge-ce/ui/components/button';
import { ShoppingBag } from 'lucide-react';
import Link from 'next/link';

import { useCartCount, useCartHydrated } from '@/stores/cart';

export function CartButton({ href, label }: { href: string; label: string }) {
  const count = useCartCount();
  const hydrated = useCartHydrated();
  const shown = hydrated ? count : 0;
  return (
    <Button asChild variant="ghost" size="icon" className="relative">
      <Link href={href} aria-label={`${label} (${shown})`}>
        <ShoppingBag className="size-5" aria-hidden />
        {shown > 0 ? (
          <span className="bg-primary text-primary-foreground absolute -end-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full text-[10px] font-semibold">
            {shown > 99 ? '99+' : shown}
          </span>
        ) : null}
      </Link>
    </Button>
  );
}
