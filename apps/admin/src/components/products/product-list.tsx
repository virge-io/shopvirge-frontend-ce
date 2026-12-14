'use client';

import { TAX_CATEGORIES, withVat, type Product } from '@shopvirge-ce/core';
import { Badge } from '@shopvirge-ce/ui/components/badge';
import { Button } from '@shopvirge-ce/ui/components/button';
import { Input } from '@shopvirge-ce/ui/components/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@shopvirge-ce/ui/components/select';
import { ImageOff, Plus, Search, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQueryStates } from 'nuqs';
import { useCallback, useMemo } from 'react';

import { DataTable, type AdminColumn } from '@/components/common/data-table';
import { DebouncedInput } from '@/components/common/debounced-input';
import { PageBody, PageHeader } from '@/components/common/page';
import { EmptyState, ErrorState, LoadingRows } from '@/components/common/query-state';
import { useCategories, useProducts, useShop } from '@/hooks/queries';
import { useFormat } from '@/hooks/use-format';
import { useAdmin } from '@/lib/admin-context';

import { productFilterParsers, toProductListParams } from './search-params';

const ALL = '__all__';

export function ProductList() {
  const t = useTranslations('products');
  const tTax = useTranslations('tax');
  const router = useRouter();
  const { imageUrl } = useAdmin();
  const fmt = useFormat();
  const [filters, setFilters] = useQueryStates(productFilterParsers, { history: 'replace' });
  const params = useMemo(() => toProductListParams(filters), [filters]);
  const products = useProducts(params);
  const categories = useCategories();
  const shop = useShop();
  const categoryName = useMemo(
    () => new Map((categories.data ?? []).map((c) => [c.id, c.name.main])),
    [categories.data],
  );
  const filtered = Object.keys(params).length > 0;
  const setQ = useCallback((q: string) => void setFilters({ q: q || null }), [setFilters]);
  const setSku = useCallback((sku: string) => void setFilters({ sku: sku || null }), [setFilters]);

  const columns = useMemo<AdminColumn<Product>[]>(
    () => [
      {
        id: 'image',
        header: '',
        enableSorting: false,
        enableHiding: false,
        meta: { className: 'w-14' },
        cell: ({ row }) => {
          const key = row.original.images.find(Boolean);
          return key ? (
            // eslint-disable-next-line @next/next/no-img-element -- images come from the shop's own image host
            <img
              src={imageUrl(key, { width: 80, height: 80 })}
              alt=""
              className="size-10 rounded object-cover"
            />
          ) : (
            <span className="bg-muted flex size-10 items-center justify-center rounded">
              <ImageOff className="text-muted-foreground size-4" />
            </span>
          );
        },
      },
      {
        id: 'name',
        accessorFn: (p) => p.name.main,
        header: t('name'),
        enableHiding: false,
        meta: { label: t('name') },
        cell: ({ row }) => (
          <div className="min-w-48">
            <Link href={`/products/${row.original.id}`} className="font-medium hover:underline">
              {row.original.name.main}
            </Link>
            <p className="text-muted-foreground font-mono text-xs">
              {row.original.sku ?? row.original.shortId ?? ''}
            </p>
          </div>
        ),
      },
      {
        id: 'category',
        accessorFn: (p) => (p.categoryId ? (categoryName.get(p.categoryId) ?? '') : ''),
        header: t('category'),
        meta: { label: t('category') },
      },
      {
        id: 'price',
        accessorFn: (p) => p.priceExVat ?? -1,
        header: t('priceExVat'),
        meta: { label: t('priceExVat'), className: 'text-end' },
        cell: ({ row }) => (
          <span className="tabular-nums">{fmt.money(row.original.priceExVat)}</span>
        ),
      },
      {
        id: 'priceIncl',
        accessorFn: (p) => p.priceExVat ?? -1,
        header: t('priceInclVat'),
        meta: { label: t('priceInclVat'), className: 'text-end' },
        cell: ({ row }) => {
          const p = row.original;
          const rate = shop.data?.vatRates[p.taxCategory];
          return (
            <span className="tabular-nums">
              {p.priceExVat === null || rate === undefined
                ? '—'
                : fmt.money(withVat(p.priceExVat, rate))}
            </span>
          );
        },
      },
      {
        id: 'tax',
        accessorFn: (p) => p.taxCategory,
        header: t('taxCategory'),
        meta: { label: t('taxCategory') },
        cell: ({ row }) => tTax(row.original.taxCategory),
      },
      {
        id: 'stock',
        accessorFn: (p) => p.stock ?? -1,
        header: t('stock'),
        meta: { label: t('stock'), className: 'text-end' },
        cell: ({ row }) => {
          const s = row.original.stock;
          return s === null ? (
            '—'
          ) : (
            <span className={s === 0 ? 'text-destructive tabular-nums' : 'tabular-nums'}>{s}</span>
          );
        },
      },
      {
        id: 'flags',
        header: t('flags'),
        enableSorting: false,
        meta: { label: t('flags') },
        cell: ({ row }) => (
          <div className="flex gap-1">
            {row.original.featured ? <Badge variant="secondary">{t('featured')}</Badge> : null}
            {row.original.isNew ? <Badge variant="secondary">{t('new')}</Badge> : null}
          </div>
        ),
      },
      {
        id: 'modified',
        accessorFn: (p) => p.modifiedAt ?? '',
        header: t('modified'),
        meta: { label: t('modified') },
        cell: ({ row }) => (
          <span className="text-muted-foreground whitespace-nowrap">
            {fmt.date(row.original.modifiedAt)}
          </span>
        ),
      },
    ],
    [t, tTax, fmt, imageUrl, categoryName, shop.data],
  );

  return (
    <>
      <PageHeader
        title={t('title')}
        actions={
          <Button size="sm" asChild>
            <Link href="/products/new">
              <Plus /> {t('new')}
            </Link>
          </Button>
        }
      />
      <PageBody>
        {products.error ? (
          <ErrorState error={products.error} onRetry={() => products.refetch()} />
        ) : null}
        {products.isPending ? (
          <LoadingRows />
        ) : products.data && products.data.length === 0 && !filtered ? (
          <EmptyState
            title={t('emptyTitle')}
            description={t('emptyDescription')}
            action={
              <Button asChild>
                <Link href="/products/new">
                  <Plus /> {t('new')}
                </Link>
              </Button>
            }
          />
        ) : (
          <DataTable
            data={products.data ?? []}
            columns={columns}
            getRowId={(p) => p.id}
            onRowClick={(p) => router.push(`/products/${p.id}`)}
            initialVisibility={{ priceIncl: false, flags: false }}
            toolbar={
              <>
                <div className="relative w-full sm:w-64">
                  <Search className="text-muted-foreground absolute start-2.5 top-1/2 size-4 -translate-y-1/2" />
                  <DebouncedInput
                    className="ps-8"
                    placeholder={t('searchPlaceholder')}
                    aria-label={t('search')}
                    value={filters.q}
                    onValueChange={setQ}
                  />
                </div>
                <DebouncedInput
                  className="w-full sm:w-40"
                  placeholder={t('idOrSku')}
                  aria-label={t('idOrSku')}
                  value={filters.sku}
                  onValueChange={setSku}
                />
                <Select
                  value={filters.category ?? ALL}
                  onValueChange={(v) => void setFilters({ category: v === ALL ? null : v })}
                >
                  <SelectTrigger className="w-full sm:w-44" aria-label={t('category')}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>{t('allCategories')}</SelectItem>
                    {(categories.data ?? []).map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name.main}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={filters.tax ?? ALL}
                  onValueChange={(v) =>
                    void setFilters({
                      tax: v === ALL ? null : (v as (typeof TAX_CATEGORIES)[number]),
                    })
                  }
                >
                  <SelectTrigger className="w-full sm:w-40" aria-label={t('taxCategory')}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>{t('allTaxCategories')}</SelectItem>
                    {TAX_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {tTax(c)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <RangeFilter
                  label={t('priceRange')}
                  type="number"
                  from={filters.priceMin === null ? '' : String(filters.priceMin)}
                  to={filters.priceMax === null ? '' : String(filters.priceMax)}
                  onChange={(from, to) =>
                    void setFilters({
                      priceMin: from === '' ? null : Number(from),
                      priceMax: to === '' ? null : Number(to),
                    })
                  }
                />
                <RangeFilter
                  label={t('modifiedRange')}
                  type="date"
                  from={filters.from ?? ''}
                  to={filters.to ?? ''}
                  onChange={(from, to) => void setFilters({ from: from || null, to: to || null })}
                />
                {filtered ? (
                  <Button variant="ghost" size="sm" onClick={() => void setFilters(null)}>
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

function RangeFilter({
  label,
  type,
  from,
  to,
  onChange,
}: {
  label: string;
  type: 'number' | 'date';
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}) {
  const t = useTranslations('products');
  return (
    <fieldset className="flex items-center gap-1">
      <legend className="sr-only">{label}</legend>
      <Input
        type={type}
        min={type === 'number' ? 0 : undefined}
        className="h-9 w-28"
        placeholder={type === 'number' ? t('min') : undefined}
        aria-label={`${label}: ${t('from')}`}
        value={from}
        onChange={(e) => onChange(e.target.value, to)}
      />
      <span className="text-muted-foreground">–</span>
      <Input
        type={type}
        min={type === 'number' ? 0 : undefined}
        className="h-9 w-28"
        placeholder={type === 'number' ? t('max') : undefined}
        aria-label={`${label}: ${t('to')}`}
        value={to}
        onChange={(e) => onChange(from, e.target.value)}
      />
    </fieldset>
  );
}
