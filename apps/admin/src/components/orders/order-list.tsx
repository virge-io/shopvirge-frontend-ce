'use client';

import type { Order } from '@shopvirge-ce/core';
import { Button } from '@shopvirge-ce/ui/components/button';
import { Input } from '@shopvirge-ce/ui/components/input';
import { Tabs, TabsList, TabsTrigger } from '@shopvirge-ce/ui/components/tabs';
import { Search, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useMemo } from 'react';

import { DataTable, type AdminColumn } from '@/components/common/data-table';
import { PageBody, PageHeader } from '@/components/common/page';
import { EmptyState, ErrorState, LoadingRows } from '@/components/common/query-state';
import { useOrders } from '@/hooks/queries';
import { useFormat } from '@/hooks/use-format';

import { OrderStatusBadge } from './order-status-badge';

const STATUS_FILTERS = ['all', 'pending', 'complete'] as const;
const filterParsers = {
  status: parseAsStringLiteral(STATUS_FILTERS).withDefault('all'),
  q: parseAsString.withDefault(''),
  from: parseAsString,
  to: parseAsString,
};

/** Orders (BF-08, BF-18): search by number or e-mail, filter by status and date. */
export function OrderList() {
  const t = useTranslations('orders');
  const router = useRouter();
  const fmt = useFormat();
  const [filters, setFilters] = useQueryStates(filterParsers, { history: 'replace' });
  const orders = useOrders(filters.status === 'all' ? {} : { status: filters.status });

  const rows = useMemo(() => {
    const q = filters.q.trim().toLowerCase().replace(/^#/, '');
    return (orders.data ?? []).filter((o) => {
      if (
        q &&
        !(
          String(o.number ?? '').includes(q) ||
          o.customerEmail?.toLowerCase().includes(q) ||
          o.id.startsWith(q)
        )
      )
        return false;
      const day = o.createdAt.slice(0, 10);
      if (filters.from && day < filters.from) return false;
      if (filters.to && day > filters.to) return false;
      return true;
    });
  }, [orders.data, filters]);

  const columns = useMemo<AdminColumn<Order>[]>(
    () => [
      {
        id: 'number',
        accessorFn: (o) => o.number ?? 0,
        header: t('number'),
        enableHiding: false,
        cell: ({ row }) => (
          <Link
            href={`/orders/${row.original.id}`}
            className="font-mono font-medium hover:underline"
          >
            #{row.original.number ?? '—'}
          </Link>
        ),
      },
      {
        id: 'created',
        accessorFn: (o) => o.createdAt,
        header: t('date'),
        meta: { label: t('date') },
        cell: ({ row }) => (
          <span className="whitespace-nowrap">{fmt.dateTime(row.original.createdAt)}</span>
        ),
      },
      {
        id: 'customer',
        accessorFn: (o) => o.customerEmail ?? '',
        header: t('customer'),
        meta: { label: t('customer') },
      },
      {
        id: 'items',
        accessorFn: (o) => o.lines.reduce((n, l) => n + l.quantity, 0),
        header: t('items'),
        meta: { label: t('items'), className: 'text-end' },
      },
      {
        id: 'total',
        accessorFn: (o) => o.total ?? 0,
        header: t('total'),
        meta: { label: t('total'), className: 'text-end' },
        cell: ({ row }) => <span className="tabular-nums">{fmt.money(row.original.total)}</span>,
      },
      {
        id: 'status',
        accessorFn: (o) => o.status,
        header: t('statusLabel'),
        meta: { label: t('statusLabel') },
        cell: ({ row }) => <OrderStatusBadge status={row.original.status} />,
      },
    ],
    [t, fmt],
  );

  const filtered = Boolean(filters.q || filters.from || filters.to);
  return (
    <>
      <PageHeader title={t('title')} />
      <PageBody>
        <Tabs
          value={filters.status}
          onValueChange={(v) => void setFilters({ status: v as (typeof STATUS_FILTERS)[number] })}
        >
          <TabsList>
            {STATUS_FILTERS.map((s) => (
              <TabsTrigger key={s} value={s}>
                {s === 'all' ? t('all') : t(`status.${s}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {orders.error ? <ErrorState error={orders.error} onRetry={() => orders.refetch()} /> : null}
        {orders.isPending ? (
          <LoadingRows />
        ) : orders.data?.length === 0 ? (
          <EmptyState title={t('emptyTitle')} description={t('emptyDescription')} />
        ) : (
          <DataTable
            data={rows}
            columns={columns}
            getRowId={(o) => o.id}
            onRowClick={(o) => router.push(`/orders/${o.id}`)}
            initialSorting={[{ id: 'created', desc: true }]}
            toolbar={
              <>
                <div className="relative w-full sm:w-64">
                  <Search className="text-muted-foreground absolute start-2.5 top-1/2 size-4 -translate-y-1/2" />
                  <Input
                    className="ps-8"
                    placeholder={t('searchPlaceholder')}
                    aria-label={t('search')}
                    value={filters.q}
                    onChange={(e) => void setFilters({ q: e.target.value || null })}
                  />
                </div>
                <div className="flex items-center gap-1">
                  <Input
                    type="date"
                    className="h-9 w-36"
                    aria-label={t('from')}
                    value={filters.from ?? ''}
                    onChange={(e) => void setFilters({ from: e.target.value || null })}
                  />
                  <span className="text-muted-foreground">–</span>
                  <Input
                    type="date"
                    className="h-9 w-36"
                    aria-label={t('to')}
                    value={filters.to ?? ''}
                    onChange={(e) => void setFilters({ to: e.target.value || null })}
                  />
                </div>
                {filtered ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void setFilters({ q: null, from: null, to: null })}
                  >
                    <X /> {t('clearFilters')}
                  </Button>
                ) : null}
              </>
            }
          />
        )}
      </PageBody>
    </>
  );
}
