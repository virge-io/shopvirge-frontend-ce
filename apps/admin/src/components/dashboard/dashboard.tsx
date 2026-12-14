'use client';

import { computeChecklist, translate } from '@shopvirge-ce/core';
import { Badge } from '@shopvirge-ce/ui/components/badge';
import { Button } from '@shopvirge-ce/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@shopvirge-ce/ui/components/card';
import { Skeleton } from '@shopvirge-ce/ui/components/skeleton';
import { ArrowRight, CircleCheck, CircleDashed, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { PageBody, PageHeader } from '@/components/common/page';
import { ErrorState } from '@/components/common/query-state';
import { OrderStatusBadge } from '@/components/orders/order-status-badge';
import {
  useCategories,
  useOrders,
  useProducts,
  useRevisionFeed,
  useShopConfig,
} from '@/hooks/queries';
import { useFormat } from '@/hooks/use-format';
import { useAdmin } from '@/lib/admin-context';

export function Dashboard() {
  const t = useTranslations('dashboard');
  const { storefrontUrl } = useAdmin();
  const config = useShopConfig();
  const products = useProducts();
  const categories = useCategories();
  const orders = useOrders();
  const activity = useRevisionFeed();
  const fmt = useFormat();

  const checklist =
    config.data && products.data && categories.data
      ? computeChecklist({
          config: config.data.config,
          stripePublicKey: config.data.stripePublicKey,
          categoryCount: categories.data.length,
          productCount: products.data.length,
        })
      : null;
  const done = checklist?.filter((i) => i.done).length ?? 0;
  const pending = orders.data?.filter((o) => o.status === 'pending') ?? [];

  return (
    <>
      <PageHeader
        title={t('title')}
        actions={
          <Button variant="outline" size="sm" asChild>
            <a href={storefrontUrl} target="_blank" rel="noreferrer">
              <ExternalLink /> {t('openShop')}
            </a>
          </Button>
        }
      />
      <PageBody>
        {config.error ? <ErrorState error={config.error} onRetry={() => config.refetch()} /> : null}

        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label={t('products')} value={products.data?.length} href="/products" />
          <Stat label={t('categories')} value={categories.data?.length} href="/categories" />
          <Stat
            label={t('pendingOrders')}
            value={orders.data ? pending.length : undefined}
            href="/orders?status=pending"
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {t('checklistTitle')}
              {checklist ? (
                <Badge variant={done === checklist.length ? 'default' : 'secondary'}>
                  {done}/{checklist.length}
                </Badge>
              ) : null}
            </CardTitle>
            <CardDescription>{t('checklistDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            {checklist ? (
              <ul className="divide-y">
                {checklist.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 py-3">
                    {item.done ? (
                      <CircleCheck
                        className="text-success size-5 shrink-0"
                        aria-label={t('done')}
                      />
                    ) : (
                      <CircleDashed
                        className="text-muted-foreground size-5 shrink-0"
                        aria-label={t('todo')}
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{t(`checklist.${item.id}.title`)}</p>
                      <p className="text-muted-foreground text-sm">
                        {t(`checklist.${item.id}.description`)}
                      </p>
                    </div>
                    {!item.done ? (
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={item.href}>
                          {t('fix')} <ArrowRight className="rtl:rotate-180" />
                        </Link>
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <Skeleton className="h-40 w-full" />
            )}
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <ListCard
            title={t('recentOrders')}
            href="/orders"
            loading={orders.isPending}
            empty={t('noOrders')}
          >
            {orders.data?.slice(0, 5).map((o) => (
              <Link
                key={o.id}
                href={`/orders/${o.id}`}
                className="hover:bg-muted/50 flex items-center gap-3 py-2.5"
              >
                <span className="w-16 font-mono text-sm">#{o.number ?? '—'}</span>
                <span className="min-w-0 flex-1 truncate text-sm">{o.customerEmail ?? '—'}</span>
                <span className="text-sm tabular-nums">{fmt.money(o.total)}</span>
                <OrderStatusBadge status={o.status} />
              </Link>
            ))}
          </ListCard>
          <ListCard
            title={t('recentActivity')}
            href="/activity"
            loading={activity.isPending}
            empty={t('noActivity')}
          >
            {activity.data?.slice(0, 5).map((r) => (
              <div key={r.id} className="flex items-center gap-3 py-2.5 text-sm">
                <Badge variant="outline">{t(`entity.${r.entityType}`)}</Badge>
                <span className="min-w-0 flex-1 truncate">{r.name ?? r.entityId}</span>
                <span className="text-muted-foreground">{fmt.relative(r.createdAt)}</span>
              </div>
            ))}
          </ListCard>
        </div>
        {categories.data && products.data && products.data.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {t('emptyCatalogue', {
              categories: categories.data.map((c) => translate(c.name, 'main')).join(', ') || '—',
            })}
          </p>
        ) : null}
      </PageBody>
    </>
  );
}

function Stat({ label, value, href }: { label: string; value: number | undefined; href: string }) {
  return (
    <Link href={href} className="bg-card hover:bg-muted/50 rounded-xl border p-4 transition-colors">
      <p className="text-muted-foreground text-sm">{label}</p>
      {value === undefined ? (
        <Skeleton className="mt-1 h-8 w-16" />
      ) : (
        <p className="text-3xl font-semibold tabular-nums">{value}</p>
      )}
    </Link>
  );
}

function ListCard({
  title,
  href,
  loading,
  empty,
  children,
}: {
  title: string;
  href: string;
  loading: boolean;
  empty: string;
  children: ReactNode;
}) {
  const t = useTranslations('dashboard');
  const items = Array.isArray(children) ? children.filter(Boolean) : children ? [children] : [];
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{title}</CardTitle>
        <Button variant="ghost" size="sm" asChild>
          <Link href={href}>
            {t('viewAll')} <ArrowRight className="rtl:rotate-180" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="divide-y">
        {loading ? (
          <Skeleton className="h-32 w-full" />
        ) : items.length ? (
          items
        ) : (
          <p className="text-muted-foreground py-4 text-sm">{empty}</p>
        )}
      </CardContent>
    </Card>
  );
}
