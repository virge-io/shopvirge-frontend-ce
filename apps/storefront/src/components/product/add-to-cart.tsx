'use client';

import { formatMoney, maxQuantity, type PricePlan } from '@shopvirge-ce/core';
import { Button } from '@shopvirge-ce/ui/components/button';
import { Input } from '@shopvirge-ce/ui/components/input';
import { Label } from '@shopvirge-ce/ui/components/label';
import { RadioGroup, RadioGroupItem } from '@shopvirge-ce/ui/components/radio-group';
import { Minus, Plus, ShoppingBag } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { useCart } from '@/stores/cart';

export interface AddToCartProduct {
  id: string;
  name: string;
  maxOne: boolean;
  stock: number | null;
  prices: Partial<Record<PricePlan, number>>;
}

export function AddToCart({
  product,
  locale,
  stockEnabled,
  cartHref,
}: {
  product: AddToCartProduct;
  locale: string;
  stockEnabled: boolean;
  cartHref: string;
}) {
  const t = useTranslations('product');
  const router = useRouter();
  const add = useCart((s) => s.add);
  const plans = (['onetime', 'monthly', 'yearly'] as const).filter(
    (p) => product.prices[p] !== undefined,
  );
  const [plan, setPlan] = useState<PricePlan>(plans[0] ?? 'onetime');
  const [quantity, setQuantity] = useState(1);
  const max = maxQuantity(product, { stockEnabled });
  const soldOut = max <= 0;
  const clamp = (n: number) => Math.max(1, Math.min(Number.isFinite(max) ? max : 999, n));
  const planLabel = { onetime: t('oneTime'), monthly: t('monthly'), yearly: t('yearly') };

  const onAdd = () => {
    add(product, quantity, plan, stockEnabled);
    toast.success(t('added'), {
      description: product.name,
      action: { label: t('viewCart'), onClick: () => router.push(cartHref) },
    });
  };

  return (
    <div className="space-y-4">
      {plans.length > 1 ? (
        <RadioGroup
          value={plan}
          onValueChange={(v) => setPlan(v as PricePlan)}
          className="grid gap-2 sm:grid-cols-3"
        >
          {plans.map((p) => (
            <Label
              key={p}
              htmlFor={`plan-${p}`}
              className="has-[[data-state=checked]]:border-primary flex cursor-pointer items-center gap-2 rounded-md border p-3"
            >
              <RadioGroupItem id={`plan-${p}`} value={p} />
              <span className="flex flex-col">
                <span className="text-sm">{planLabel[p]}</span>
                <span className="font-semibold">{formatMoney(product.prices[p]!, locale)}</span>
              </span>
            </Label>
          ))}
        </RadioGroup>
      ) : null}
      <div className="flex items-end gap-3">
        {!product.maxOne ? (
          <div className="space-y-1">
            <Label htmlFor="qty" className="text-sm">
              {t('quantity')}
            </Label>
            <div className="flex items-center rounded-md border">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setQuantity((q) => clamp(q - 1))}
                aria-label="−"
                disabled={quantity <= 1}
              >
                <Minus className="size-4" />
              </Button>
              <Input
                id="qty"
                type="number"
                inputMode="numeric"
                min={1}
                max={Number.isFinite(max) ? max : undefined}
                value={quantity}
                onChange={(e) => setQuantity(clamp(Number(e.target.value) || 1))}
                className="w-14 [appearance:textfield] border-0 text-center shadow-none focus-visible:ring-0"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setQuantity((q) => clamp(q + 1))}
                aria-label="+"
                disabled={quantity >= max}
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </div>
        ) : null}
        <Button size="lg" className="flex-1" onClick={onAdd} disabled={soldOut}>
          <ShoppingBag className="size-4" aria-hidden />
          {soldOut ? t('outOfStock') : t('addToCart')}
        </Button>
      </div>
    </div>
  );
}
