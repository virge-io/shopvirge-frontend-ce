import { formatMoney } from '@shopvirge-ce/core';
import { cn } from '@shopvirge-ce/ui/lib/utils';

interface PriceProps {
  amount: number;
  compareAt?: number | null;
  locale: string;
  suffix?: string;
  className?: string;
}

export function Price({ amount, compareAt, locale, suffix, className }: PriceProps) {
  const onSale = compareAt != null && compareAt > amount;
  return (
    <span className={cn('inline-flex items-baseline gap-2', className)}>
      <span className={cn('font-semibold', onSale ? 'text-price-sale' : 'text-price')}>
        {formatMoney(amount, locale)}
        {suffix ? (
          <span className="text-muted-foreground ms-1 text-sm font-normal">{suffix}</span>
        ) : null}
      </span>
      {onSale ? (
        <s className="text-muted-foreground text-sm" aria-label={formatMoney(compareAt, locale)}>
          {formatMoney(compareAt, locale)}
        </s>
      ) : null}
    </span>
  );
}
