'use client';

import type { Revision, RevisionEntityType, TrashItem } from '@shopvirge-ce/core';
import { Badge } from '@shopvirge-ce/ui/components/badge';
import { Button } from '@shopvirge-ce/ui/components/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@shopvirge-ce/ui/components/select';
import { ArchiveRestore } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useMemo } from 'react';

import { DataTable, type AdminColumn } from '@/components/common/data-table';
import { PageBody, PageHeader } from '@/components/common/page';
import { EmptyState, ErrorState, LoadingRows } from '@/components/common/query-state';
import { useActorLabel, useRestoreFeedback } from '@/components/revisions/revision-history';
import { RevisionDiffDialog } from '@/components/revisions/revision-diff-dialog';
import { qk, useAdminMutation, useRevisionFeed, useTrash } from '@/hooks/queries';
import { useFormat } from '@/hooks/use-format';
import { useAdmin } from '@/lib/admin-context';

const ENTITY_TYPES = [
  'product',
  'category',
  'tag',
  'attribute',
] as const satisfies readonly RevisionEntityType[];
const ACTIONS = ['create', 'update', 'delete', 'restore', 'baseline'] as const;

export const entityHref = (type: RevisionEntityType, id: string) =>
  type === 'product'
    ? `/products/${id}`
    : type === 'category'
      ? '/categories'
      : type === 'tag'
        ? '/tags'
        : '/attributes';

/** Activity feed (BF-27): what changed, by whom, with a diff per change. */
export function ActivityView() {
  const t = useTranslations('activity');
  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />
      <PageBody>
        <Feed />
      </PageBody>
    </>
  );
}

/** Trash (BF-27): deleted catalogue items that can be restored. */
export function TrashView() {
  const t = useTranslations('activity');
  return (
    <>
      <PageHeader title={t('trash')} description={t('trashDescription')} />
      <PageBody>
        <Trash />
      </PageBody>
    </>
  );
}

function Feed() {
  const t = useTranslations('activity');
  const tr = useTranslations('revisions');
  const fmt = useFormat();
  const actor = useActorLabel();
  const [type, setType] = useQueryState('type', parseAsStringLiteral(ENTITY_TYPES));
  const feed = useRevisionFeed(type ?? undefined);

  const columns = useMemo<AdminColumn<Revision>[]>(
    () => [
      {
        id: 'when',
        accessorFn: (r) => r.createdAt ?? '',
        header: t('when'),
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {row.original.createdAt ? fmt.dateTime(row.original.createdAt) : '—'}
          </span>
        ),
      },
      {
        id: 'type',
        accessorFn: (r) => r.entityType,
        header: t('type'),
        meta: { label: t('type') },
        cell: ({ row }) => t(`entity.${row.original.entityType}`),
      },
      {
        id: 'name',
        accessorFn: (r) => r.name ?? '',
        header: t('name'),
        enableHiding: false,
        cell: ({ row }) =>
          row.original.action === 'delete' ? (
            <span>{row.original.name ?? row.original.entityId}</span>
          ) : (
            <Link
              href={entityHref(row.original.entityType, row.original.entityId)}
              className="font-medium hover:underline"
            >
              {row.original.name ?? row.original.entityId}
            </Link>
          ),
      },
      {
        id: 'action',
        accessorFn: (r) => r.action,
        header: t('action'),
        meta: { label: t('action') },
        cell: ({ row }) => (
          <Badge variant="outline">
            {tr(`action.${ACTIONS.find((a) => a === row.original.action) ?? 'update'}`)}
          </Badge>
        ),
      },
      {
        id: 'by',
        accessorFn: (r) => actor(r.createdBy),
        header: t('by'),
        meta: { label: t('by') },
      },
      {
        id: 'diff',
        header: '',
        enableSorting: false,
        enableHiding: false,
        cell: ({ row, table }) => {
          const rows = table.options.data as Revision[];
          const previous = rows
            .filter(
              (r) =>
                r.entityType === row.original.entityType &&
                r.entityId === row.original.entityId &&
                r.revisionNo < row.original.revisionNo,
            )
            .sort((a, b) => b.revisionNo - a.revisionNo)[0];
          return <RevisionDiffDialog revision={row.original} previous={previous ?? null} />;
        },
      },
    ],
    [t, tr, fmt, actor],
  );

  return (
    <>
      {feed.error ? <ErrorState error={feed.error} onRetry={() => feed.refetch()} /> : null}
      {feed.isPending ? (
        <LoadingRows />
      ) : (
        <DataTable
          data={feed.data ?? []}
          columns={columns}
          getRowId={(r) => r.id}
          initialSorting={[{ id: 'when', desc: true }]}
          toolbar={
            <Select
              value={type ?? 'all'}
              onValueChange={(v) => void setType(v === 'all' ? null : (v as RevisionEntityType))}
            >
              <SelectTrigger className="w-44" aria-label={t('type')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('allTypes')}</SelectItem>
                {ENTITY_TYPES.map((e) => (
                  <SelectItem key={e} value={e}>
                    {t(`entity.${e}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />
      )}
    </>
  );
}

function Trash() {
  const t = useTranslations('activity');
  const fmt = useFormat();
  const { api } = useAdmin();
  const feedback = useRestoreFeedback();
  const trash = useTrash();
  const restore = useAdminMutation({
    mutationFn: (item: TrashItem) => api.revisions.restoreDeleted(item.entityType, item.id),
    invalidate: [qk.trash, qk.allRevisions, qk.allProducts, qk.categories, qk.tags, qk.attributes],
    success: false,
    onSuccess: feedback,
  });

  const columns = useMemo<AdminColumn<TrashItem>[]>(
    () => [
      { id: 'name', accessorFn: (i) => i.name ?? i.id, header: t('name'), enableHiding: false },
      {
        id: 'type',
        accessorFn: (i) => i.entityType,
        header: t('type'),
        meta: { label: t('type') },
        cell: ({ row }) => t(`entity.${row.original.entityType}`),
      },
      {
        id: 'deleted',
        accessorFn: (i) => i.deletedAt ?? '',
        header: t('deletedAt'),
        meta: { label: t('deletedAt') },
        cell: ({ row }) => (row.original.deletedAt ? fmt.dateTime(row.original.deletedAt) : '—'),
      },
      {
        id: 'restore',
        header: '',
        enableSorting: false,
        enableHiding: false,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <Button
            variant="outline"
            size="sm"
            disabled={restore.isPending}
            onClick={() => restore.mutate(row.original)}
          >
            <ArchiveRestore /> {t('restore')}
          </Button>
        ),
      },
    ],
    [t, fmt, restore],
  );

  if (trash.error) return <ErrorState error={trash.error} onRetry={() => trash.refetch()} />;
  if (trash.isPending) return <LoadingRows />;
  if (!trash.data.length)
    return <EmptyState title={t('trashEmptyTitle')} description={t('trashEmptyDescription')} />;
  return (
    <DataTable
      data={trash.data}
      columns={columns}
      getRowId={(i) => `${i.entityType}:${i.id}`}
      initialSorting={[{ id: 'deleted', desc: true }]}
    />
  );
}
