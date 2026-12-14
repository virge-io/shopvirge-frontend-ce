'use client';

import type { OrderStatus } from '@shopvirge-ce/core';
import { Button } from '@shopvirge-ce/ui/components/button';
import { Card, CardContent, CardHeader, CardTitle } from '@shopvirge-ce/ui/components/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@shopvirge-ce/ui/components/select';
import { Separator } from '@shopvirge-ce/ui/components/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@shopvirge-ce/ui/components/table';
import { ArrowLeft, Mail } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { PageBody, PageHeader } from '@/components/common/page';
import { ErrorState, LoadingRows } from '@/components/common/query-state';
import { qk, useAdminMutation, useOrder } from '@/hooks/queries';
import { useFormat } from '@/hooks/use-format';
import { useAdmin } from '@/lib/admin-context';

import { ORDER_STATUSES, OrderStatusBadge } from './order-status-badge';

/** Order detail with status changes (BF-19, BF-20). */
export function OrderDetail({ orderId }: { orderId: string }) {
  const t = useTranslations('orders');
  const fmt = useFormat();
  const { api } = useAdmin();
  const order = useOrder(orderId);
  const [nextStatus, setNextStatus] = useState<OrderStatus | null>(null);

  const setStatus = useAdminMutation({
    mutationFn: (status: OrderStatus) => api.orders.setStatus(orderId, status),
    invalidate: [qk.order(orderId), qk.allOrders],
    success: t('statusChanged'),
    onSuccess: () => setNextStatus(null),
  });

  const back = (
    <Button variant="ghost" size="sm" asChild>
      <Link href="/orders">
        <ArrowLeft className="rtl:rotate-180" /> {t('backToOrders')}
      </Link>
    </Button>
  );
  if (order.error) {
    return (
      <>
        <PageHeader title={t('detailTitle')} actions={back} />
        <PageBody>
          <ErrorState error={order.error} onRetry={() => order.refetch()} />
        </PageBody>
      </>
    );
  }
  if (!order.data) {
    return (
      <>
        <PageHeader title={t('detailTitle')} actions={back} />
        <PageBody>
          <LoadingRows rows={8} />
        </PageBody>
      </>
    );
  }
  const o = order.data;
  const subtotal = o.lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            {t('orderNumber', { number: o.number ?? '—' })} <OrderStatusBadge status={o.status} />
          </span>
        }
        description={fmt.dateTime(o.createdAt)}
        actions={back}
      />
      <PageBody>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>{t('items')}</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('product')}</TableHead>
                    <TableHead className="text-end">{t('quantity')}</TableHead>
                    <TableHead className="text-end">{t('price')}</TableHead>
                    <TableHead className="text-end">{t('lineTotal')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {o.lines.map((l, i) => (
                    <TableRow key={`${l.productId}-${i}`}>
                      <TableCell>
                        <Link
                          href={`/products/${l.productId}`}
                          className="font-medium hover:underline"
                        >
                          {l.productName}
                        </Link>
                        {l.plan !== 'onetime' ? (
                          <p className="text-muted-foreground text-xs">{t(`plan.${l.plan}`)}</p>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-end tabular-nums">{l.quantity}</TableCell>
                      <TableCell className="text-end tabular-nums">{fmt.money(l.price)}</TableCell>
                      <TableCell className="text-end tabular-nums">
                        {fmt.money(l.price * l.quantity)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={3}>{t('subtotal')}</TableCell>
                    <TableCell className="text-end tabular-nums">{fmt.money(subtotal)}</TableCell>
                  </TableRow>
                  {o.shippingFee !== null ? (
                    <TableRow>
                      <TableCell colSpan={3}>{t('shipping')}</TableCell>
                      <TableCell className="text-end tabular-nums">
                        {fmt.money(o.shippingFee)}
                      </TableCell>
                    </TableRow>
                  ) : null}
                  <TableRow>
                    <TableCell colSpan={3} className="font-semibold">
                      {t('total')}
                    </TableCell>
                    <TableCell className="text-end font-semibold tabular-nums">
                      {fmt.money(o.total ?? subtotal + (o.shippingFee ?? 0))}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{t('statusLabel')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Select
                  value={nextStatus ?? o.status}
                  onValueChange={(v) => setNextStatus(v as OrderStatus)}
                >
                  <SelectTrigger className="w-full" aria-label={t('statusLabel')}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ORDER_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {t(`status.${s}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {nextStatus && nextStatus !== o.status ? (
                  <ConfirmDialog
                    trigger={
                      <Button className="w-full" disabled={setStatus.isPending}>
                        {t('changeStatus')}
                      </Button>
                    }
                    title={t('changeStatusTitle', {
                      status: t(`status.${nextStatus as (typeof ORDER_STATUSES)[number]}`),
                    })}
                    description={t('changeStatusDescription')}
                    confirmLabel={t('changeStatus')}
                    destructive={nextStatus === 'cancelled'}
                    onConfirm={() => setStatus.mutate(nextStatus)}
                  />
                ) : null}
                {o.completedAt ? (
                  <p className="text-muted-foreground text-sm">
                    {t('completedAt', { date: fmt.dateTime(o.completedAt) })}
                  </p>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('customer')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {o.customerEmail ? (
                  <a
                    href={`mailto:${o.customerEmail}`}
                    className="flex items-center gap-2 hover:underline"
                  >
                    <Mail className="size-4" /> {o.customerEmail}
                  </a>
                ) : (
                  <p className="text-muted-foreground">—</p>
                )}
                {o.notes ? (
                  <>
                    <Separator />
                    <div>
                      <p className="font-medium">{t('notes')}</p>
                      <p className="text-muted-foreground whitespace-pre-wrap">{o.notes}</p>
                    </div>
                  </>
                ) : null}
                <Separator />
                <p className="text-muted-foreground font-mono text-xs break-all">{o.id}</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </PageBody>
    </>
  );
}
