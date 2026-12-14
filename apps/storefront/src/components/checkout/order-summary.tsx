import { formatMoney, type Order } from '@shopvirge-ce/core';
import { Separator } from '@shopvirge-ce/ui/components/separator';
import { getTranslations } from 'next-intl/server';

export async function OrderSummary({ order, locale }: { order: Order; locale: string }) {
  const t = await getTranslations('cart');
  return (
    <div className="space-y-3 text-sm">
      <ul className="space-y-2">
        {order.lines.map((l) => (
          <li key={`${l.productId}-${l.plan}`} className="flex justify-between gap-4">
            <span>
              {l.quantity} × {l.productName}
            </span>
            <span>{formatMoney(l.price * l.quantity, locale)}</span>
          </li>
        ))}
      </ul>
      <Separator />
      {order.shippingFee ? (
        <div className="flex justify-between">
          <span>{t('shipping')}</span>
          <span>{formatMoney(order.shippingFee, locale)}</span>
        </div>
      ) : null}
      <div className="flex justify-between text-base font-semibold">
        <span>{t('total')}</span>
        <span>{formatMoney(order.total ?? 0, locale)}</span>
      </div>
    </div>
  );
}
