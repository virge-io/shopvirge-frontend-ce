'use client';

import { estimateShipping, formatMoney, type ShippingSettings } from '@shopvirge-ce/core';
import { checkoutSchema, type CheckoutForm } from '@shopvirge-ce/core/schemas';
import { Alert, AlertDescription } from '@shopvirge-ce/ui/components/alert';
import { Button } from '@shopvirge-ce/ui/components/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@shopvirge-ce/ui/components/card';
import { Checkbox } from '@shopvirge-ce/ui/components/checkbox';
import { Input } from '@shopvirge-ce/ui/components/input';
import { Label } from '@shopvirge-ce/ui/components/label';
import { Separator } from '@shopvirge-ce/ui/components/separator';
import { Skeleton } from '@shopvirge-ce/ui/components/skeleton';
import { Textarea } from '@shopvirge-ce/ui/components/textarea';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState, useTransition } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';

import { EmptyState } from '@/components/empty-state';
import { placeOrderAction, priceCartAction, type CartView as CartData } from '@/lib/actions';
import { routes } from '@/lib/routes';
import { useCart, useCartHydrated } from '@/stores/cart';

interface Props {
  locale: string;
  shipping: ShippingSettings;
}

export function CartView({ locale, shipping }: Props) {
  const t = useTranslations('cart');
  const tv = useTranslations();
  const tp = useTranslations('product');
  const router = useRouter();
  const hydrated = useCartHydrated();
  const lines = useCart((s) => s.lines);
  const { setQuantity, remove, replace } = useCart.getState();
  const [data, setData] = useState<CartData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pricing, startPricing] = useTransition();
  const key = useMemo(() => JSON.stringify(lines), [lines]);

  useEffect(() => {
    if (!hydrated || lines.length === 0) return;
    startPricing(async () => {
      try {
        const result = await priceCartAction(locale, lines);
        setData(result);
        setError(null);
        if (result.removed.length) {
          setNotice(t('removedItems'));
          replace(
            lines.filter(
              (l) => !result.removed.some((r) => r.productId === l.productId && r.plan === l.plan),
            ),
          );
        }
      } catch {
        setError(tv('common.errorDescription'));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-price when the cart content changes
  }, [hydrated, key, locale]);

  const form = useForm<z.input<typeof checkoutSchema>, unknown, CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { email: '', notes: '', acceptTerms: false as unknown as true },
  });
  const acceptTerms = useWatch({ control: form.control, name: 'acceptTerms' });
  const [placing, startPlacing] = useTransition();

  const onSubmit = form.handleSubmit((values) =>
    startPlacing(async () => {
      const result = await placeOrderAction(locale, lines, values);
      if (result.ok) {
        router.push(routes.checkout(locale, result.orderId));
        return;
      }
      if (result.fieldErrors) {
        for (const [field, message] of Object.entries(result.fieldErrors)) {
          form.setError(field as keyof CheckoutForm, { message });
        }
      }
      setError(
        result.error === 'outOfStock'
          ? t('outOfStock')
          : result.error === 'mixedPlans'
            ? t('mixedPlans')
            : result.error === 'notFound'
              ? t('removedItems')
              : tv('common.errorDescription'),
      );
    }),
  );

  if (hydrated && lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title={t('empty')}
        description={t('emptyHint')}
        action={
          <Button asChild>
            <Link href={routes.products(locale)}>{t('continueShopping')}</Link>
          </Button>
        }
      />
    );
  }

  if (!hydrated || (data === null && !error)) {
    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]" aria-busy="true">
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const viewLines = data?.lines ?? [];
  const subtotal = data?.quote?.subtotal ?? viewLines.reduce((s, l) => s + l.lineTotal, 0);
  const estimate = estimateShipping(subtotal, true, shipping);
  const shippingFee = data?.quote ? data.quote.shippingFee : estimate.fee;
  const total = data?.quote?.total ?? subtotal + shippingFee;
  const fieldError = (name: keyof CheckoutForm) => {
    const msg = form.formState.errors[name]?.message;
    return msg ? tv(msg as never) : null;
  };
  const planSuffix = { onetime: '', monthly: ` ${tp('perMonth')}`, yearly: ` ${tp('perYear')}` };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        {notice ? (
          <Alert>
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        ) : null}
        {data?.mixedPlans ? (
          <Alert variant="destructive">
            <AlertDescription>{t('mixedPlans')}</AlertDescription>
          </Alert>
        ) : null}
        <ul className="divide-y rounded-lg border" aria-busy={pricing}>
          {viewLines.map((l) => (
            <li key={`${l.productId}-${l.plan}`} className="flex gap-4 p-4">
              <Link
                href={routes.product(locale, l)}
                className="bg-muted size-20 shrink-0 overflow-hidden rounded-md"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- deployment specific host */}
                {l.image ? <img src={l.image} alt="" className="size-full object-cover" /> : null}
              </Link>
              <div className="flex flex-1 flex-col gap-2">
                <div className="flex justify-between gap-2">
                  <Link href={routes.product(locale, l)} className="font-medium hover:underline">
                    {l.name}
                  </Link>
                  <span className="font-semibold">{formatMoney(l.lineTotal, locale)}</span>
                </div>
                <span className="text-muted-foreground text-sm">
                  {formatMoney(l.unitPrice, locale)}
                  {planSuffix[l.plan]}
                </span>
                <div className="flex items-center gap-2">
                  <div className="flex items-center rounded-md border">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label="−"
                      onClick={() => setQuantity(l.productId, l.plan, l.quantity - 1)}
                    >
                      <Minus className="size-3" />
                    </Button>
                    <span className="w-8 text-center text-sm" aria-label={tp('quantity')}>
                      {l.quantity}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label="+"
                      disabled={l.maxQuantity !== null && l.quantity >= l.maxQuantity}
                      onClick={() => setQuantity(l.productId, l.plan, l.quantity + 1)}
                    >
                      <Plus className="size-3" />
                    </Button>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => remove(l.productId, l.plan)}>
                    <Trash2 className="size-4" aria-hidden /> {t('remove')}
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <Button asChild variant="link" className="px-0">
          <Link href={routes.products(locale)}>{t('continueShopping')}</Link>
        </Button>
      </div>

      <Card className="h-fit lg:sticky lg:top-24">
        <CardHeader>
          <CardTitle>{t('checkout')}</CardTitle>
        </CardHeader>
        <form onSubmit={onSubmit} noValidate>
          <CardContent className="space-y-4">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt>{t('subtotal')}</dt>
                <dd>{formatMoney(subtotal, locale)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>{t('shipping')}</dt>
                <dd>{shippingFee === 0 ? t('freeShipping') : formatMoney(shippingFee, locale)}</dd>
              </div>
              {estimate.threshold !== null && shippingFee > 0 ? (
                <p className="text-muted-foreground text-xs">
                  {t('freeShippingHint', { amount: formatMoney(estimate.threshold, locale) })}
                </p>
              ) : null}
              <Separator />
              <div className="flex justify-between text-base font-semibold">
                <dt>{t('total')}</dt>
                <dd>{formatMoney(total, locale)}</dd>
              </div>
            </dl>
            <div className="space-y-1">
              <Label htmlFor="email">{t('email')}</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                aria-invalid={!!fieldError('email')}
                {...form.register('email')}
              />
              {fieldError('email') ? (
                <p className="text-destructive text-sm">{fieldError('email')}</p>
              ) : null}
            </div>
            <div className="space-y-1">
              <Label htmlFor="notes">{t('notes')}</Label>
              <Textarea id="notes" rows={2} {...form.register('notes')} />
            </div>
            <div className="space-y-1">
              <div className="flex items-start gap-2">
                <Checkbox
                  id="acceptTerms"
                  checked={acceptTerms === true}
                  onCheckedChange={(c) =>
                    form.setValue('acceptTerms', (c === true) as true, {
                      shouldValidate: form.formState.isSubmitted,
                    })
                  }
                  aria-invalid={!!fieldError('acceptTerms')}
                />
                <Label htmlFor="acceptTerms" className="text-sm leading-snug font-normal">
                  {t.rich('acceptTerms', {
                    terms: (chunks) => (
                      <Link
                        href={routes.info(locale, 'terms')}
                        target="_blank"
                        className="underline"
                      >
                        {chunks}
                      </Link>
                    ),
                  })}
                </Label>
              </div>
              {fieldError('acceptTerms') ? (
                <p className="text-destructive text-sm">{fieldError('acceptTerms')}</p>
              ) : null}
            </div>
            {error ? (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}
          </CardContent>
          <CardFooter className="pt-4">
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={placing || pricing || !!data?.mixedPlans || viewLines.length === 0}
            >
              {placing ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {placing ? t('placingOrder') : t('placeOrder')}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
