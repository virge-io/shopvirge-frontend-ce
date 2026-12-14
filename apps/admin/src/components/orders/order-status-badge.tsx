'use client';

import type { OrderStatus } from '@shopvirge-ce/core';
import { Badge } from '@shopvirge-ce/ui/components/badge';
import { useTranslations } from 'next-intl';

export const ORDER_STATUSES = ['pending', 'complete', 'cancelled'] as const;

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const t = useTranslations('orders.status');
  const known = (ORDER_STATUSES as readonly string[]).includes(status);
  const variant =
    status === 'complete' ? 'default' : status === 'cancelled' ? 'destructive' : 'secondary';
  return (
    <Badge variant={variant}>{known ? t(status as (typeof ORDER_STATUSES)[number]) : status}</Badge>
  );
}
