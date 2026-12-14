'use client';

import { slugify, type Tag } from '@shopvirge-ce/core';
import { tagFormSchema, type TagForm } from '@shopvirge-ce/core/schemas';
import { Button } from '@shopvirge-ce/ui/components/button';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { DataTable, type AdminColumn } from '@/components/common/data-table';
import { PageBody, PageHeader } from '@/components/common/page';
import { EmptyState, ErrorState, LoadingRows } from '@/components/common/query-state';
import { TextField, TranslationFields } from '@/components/form/fields';
import { FormDialog } from '@/components/form/form-dialog';
import { fromFormText } from '@/components/products/product-form-mapping';
import { qk, useAdminMutation, useShopLanguages, useTags } from '@/hooks/queries';
import { useAdmin } from '@/lib/admin-context';
import { RevisionHistoryDialog } from '@/components/revisions/revision-history-dialog';

type FormInput = z.input<typeof tagFormSchema>;

/** Tags (BF-30): labels used for storefront filters and badges, e.g. "Sale" or "Eco". */
export function TagList() {
  const t = useTranslations('tags');
  const tc = useTranslations('common');
  const { api } = useAdmin();
  const tags = useTags();
  const languages = useShopLanguages();
  const [editing, setEditing] = useState<Tag | 'new' | null>(null);
  const remove = useAdminMutation({
    mutationFn: (id: string) => api.tags.remove(id),
    invalidate: [qk.tags, qk.trash, qk.allRevisions],
    success: t('deleted'),
  });

  const columns = useMemo<AdminColumn<Tag>[]>(
    () => [
      {
        id: 'name',
        accessorFn: (tag) => tag.name.main,
        header: t('name'),
        cell: ({ row }) => <span className="font-medium">{row.original.name.main}</span>,
      },
      ...languages
        .filter((l) => l.slot !== 'main')
        .map<AdminColumn<Tag>>((l) => ({
          id: l.slot,
          accessorFn: (tag) => tag.name[l.slot] ?? '',
          header: l.name,
          meta: { label: l.name },
          cell: ({ getValue }) =>
            (getValue() as string) || <span className="text-muted-foreground">—</span>,
        })),
      {
        id: 'key',
        accessorFn: (tag) => tag.key,
        header: t('key'),
        meta: { label: t('key') },
        cell: ({ getValue }) => <code className="text-xs">{getValue() as string}</code>,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        enableHiding: false,
        meta: { className: 'w-32' },
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              onClick={() => setEditing(row.original)}
              aria-label={tc('edit')}
            >
              <Pencil />
            </Button>
            <RevisionHistoryDialog
              entityType="tag"
              entityId={row.original.id}
              name={row.original.name.main}
            />
            <ConfirmDialog
              trigger={
                <Button variant="ghost" size="icon" className="size-8" aria-label={tc('delete')}>
                  <Trash2 />
                </Button>
              }
              title={t('deleteTitle', { name: row.original.name.main })}
              description={t('deleteDescription')}
              onConfirm={() => remove.mutate(row.original.id)}
            />
          </div>
        ),
      },
    ],
    [t, tc, languages, remove],
  );

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <Button size="sm" onClick={() => setEditing('new')}>
            <Plus /> {t('new')}
          </Button>
        }
      />
      <PageBody>
        {tags.error ? <ErrorState error={tags.error} onRetry={() => tags.refetch()} /> : null}
        {tags.isPending ? (
          <LoadingRows />
        ) : tags.data?.length === 0 ? (
          <EmptyState
            title={t('emptyTitle')}
            description={t('emptyDescription')}
            action={
              <Button onClick={() => setEditing('new')}>
                <Plus /> {t('new')}
              </Button>
            }
          />
        ) : (
          <DataTable
            data={tags.data ?? []}
            columns={columns}
            getRowId={(tag) => tag.id}
            initialSorting={[{ id: 'name', desc: false }]}
            onRowClick={setEditing}
          />
        )}
      </PageBody>
      {editing ? (
        <TagDialog tag={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      ) : null}
    </>
  );
}

function TagDialog({ tag, onClose }: { tag: Tag | null; onClose: () => void }) {
  const t = useTranslations('tags');
  const { api } = useAdmin();
  const languages = useShopLanguages();
  const form = useForm<FormInput, unknown, TagForm>({
    resolver: zodResolver(tagFormSchema),
    defaultValues: {
      key: tag?.key ?? '',
      name: { main: tag?.name.main ?? '', alt1: tag?.name.alt1 ?? '', alt2: tag?.name.alt2 ?? '' },
    },
  });
  const save = useAdminMutation({
    mutationFn: async (values: TagForm) => {
      const input = {
        key: values.key || slugify(values.name.main),
        name: fromFormText(values.name),
      };
      if (tag) await api.tags.update(tag.id, input);
      else await api.tags.create(input);
    },
    invalidate: [qk.tags, qk.allRevisions],
    onSuccess: onClose,
  });
  return (
    <FormDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={tag ? t('edit') : t('new')}
      form={form}
      onSubmit={(v) => save.mutate(v)}
      pending={save.isPending}
    >
      <TranslationFields<FormInput>
        languages={languages}
        fields={[{ name: 'name', label: t('name') }]}
      />
      <TextField<FormInput> name="key" label={t('key')} description={t('keyDescription')} />
    </FormDialog>
  );
}
