'use client';

import type { Category } from '@shopvirge-ce/core';
import { categoryFormSchema, type CategoryForm } from '@shopvirge-ce/core/schemas';
import { Button } from '@shopvirge-ce/ui/components/button';
import { Checkbox } from '@shopvirge-ce/ui/components/checkbox';
import { FormControl, FormField, FormItem, FormLabel } from '@shopvirge-ce/ui/components/form';
import { Input } from '@shopvirge-ce/ui/components/input';
import { Label } from '@shopvirge-ce/ui/components/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@shopvirge-ce/ui/components/table';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDown, ArrowUp, ImageOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { PageBody, PageHeader } from '@/components/common/page';
import { EmptyState, ErrorState, LoadingRows } from '@/components/common/query-state';
import { FieldMessage, TranslationFields } from '@/components/form/fields';
import { FormDialog } from '@/components/form/form-dialog';
import { ImageUpload } from '@/components/form/image-field';
import { fromFormText } from '@/components/products/product-form-mapping';
import {
  qk,
  useAdminMutation,
  useCategories,
  useProducts,
  useShopLanguages,
} from '@/hooks/queries';
import { useAdmin } from '@/lib/admin-context';
import { RevisionHistoryDialog } from '@/components/revisions/revision-history-dialog';

type FormInput = z.input<typeof categoryFormSchema>;

const text = (t?: { main: string; alt1?: string; alt2?: string }) => ({
  main: t?.main ?? '',
  alt1: t?.alt1 ?? '',
  alt2: t?.alt2 ?? '',
});

export function CategoryList() {
  const t = useTranslations('categories');
  const tc = useTranslations('common');
  const { api, imageUrl } = useAdmin();
  const categories = useCategories();
  const products = useProducts();
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [detach, setDetach] = useState(false);

  const productCount = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products.data ?? [])
      if (p.categoryId) counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
    return counts;
  }, [products.data]);

  const move = useAdminMutation({
    mutationFn: ({ id, direction }: { id: string; direction: 'up' | 'down' }) =>
      api.categories.move(id, direction),
    invalidate: [qk.categories],
    success: false,
  });
  const remove = useAdminMutation({
    mutationFn: ({ id, detachProducts }: { id: string; detachProducts: boolean }) =>
      api.categories.remove(id, { detachProducts }),
    invalidate: [qk.categories, qk.allProducts, qk.trash, qk.allRevisions],
    success: t('deleted'),
  });

  const list = categories.data ?? [];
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
        {categories.error ? (
          <ErrorState error={categories.error} onRetry={() => categories.refetch()} />
        ) : null}
        {categories.isPending ? (
          <LoadingRows />
        ) : list.length === 0 ? (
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
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-24">{t('order')}</TableHead>
                  <TableHead className="w-14" />
                  <TableHead>{t('name')}</TableHead>
                  <TableHead className="text-end">{t('products')}</TableHead>
                  <TableHead className="w-36" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((c, i) => {
                  const count = productCount.get(c.id) ?? 0;
                  return (
                    <TableRow key={c.id}>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            disabled={i === 0 || move.isPending}
                            onClick={() => move.mutate({ id: c.id, direction: 'up' })}
                            aria-label={t('moveUp')}
                          >
                            <ArrowUp />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            disabled={i === list.length - 1 || move.isPending}
                            onClick={() => move.mutate({ id: c.id, direction: 'down' })}
                            aria-label={t('moveDown')}
                          >
                            <ArrowDown />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        {c.images.main ? (
                          // eslint-disable-next-line @next/next/no-img-element -- images come from the shop's own image host
                          <img
                            src={imageUrl(c.images.main, { width: 80, height: 80 })}
                            alt=""
                            className="size-10 rounded object-cover"
                          />
                        ) : (
                          <span
                            className="flex size-10 items-center justify-center rounded"
                            style={{ backgroundColor: c.color }}
                          >
                            <ImageOff className="size-4 text-white/80" />
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          className="text-start font-medium hover:underline"
                          onClick={() => setEditing(c)}
                        >
                          {c.name.main}
                        </button>
                        {c.description.main ? (
                          <p className="text-muted-foreground line-clamp-1 text-sm">
                            {c.description.main}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-end tabular-nums">{count}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            onClick={() => setEditing(c)}
                            aria-label={tc('edit')}
                          >
                            <Pencil />
                          </Button>
                          <RevisionHistoryDialog
                            entityType="category"
                            entityId={c.id}
                            name={c.name.main}
                          />
                          <ConfirmDialog
                            trigger={
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                aria-label={tc('delete')}
                                onClick={() => setDetach(false)}
                              >
                                <Trash2 />
                              </Button>
                            }
                            title={t('deleteTitle', { name: c.name.main })}
                            description={
                              count > 0 ? (
                                <span className="space-y-3">
                                  <span className="block">
                                    {t('deleteWithProducts', { count })}
                                  </span>
                                  <span className="flex items-center gap-2">
                                    <Checkbox
                                      id={`detach-${c.id}`}
                                      checked={detach}
                                      onCheckedChange={(v) => setDetach(Boolean(v))}
                                    />
                                    <Label htmlFor={`detach-${c.id}`}>{t('detachProducts')}</Label>
                                  </span>
                                </span>
                              ) : (
                                t('deleteDescription')
                              )
                            }
                            onConfirm={() =>
                              remove.mutate({ id: c.id, detachProducts: count > 0 && detach })
                            }
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </PageBody>
      {editing ? (
        <CategoryDialog
          category={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </>
  );
}

function CategoryDialog({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const t = useTranslations('categories');
  const { api } = useAdmin();
  const languages = useShopLanguages();
  const form = useForm<FormInput, unknown, CategoryForm>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: text(category?.name),
      description: text(category?.description),
      color: category?.color ?? '#3b5b92',
      icon: category?.icon ?? null,
      images: { ...category?.images },
    },
  });
  const save = useAdminMutation({
    mutationFn: async (values: CategoryForm) => {
      const input = {
        name: fromFormText(values.name),
        description: fromFormText({ ...values.description, main: values.description.main ?? '' }),
        color: values.color,
        icon: values.icon,
        images: Object.fromEntries(Object.entries(values.images).filter(([, v]) => Boolean(v))),
      };
      if (category) await api.categories.update(category.id, input);
      else await api.categories.create(input);
    },
    invalidate: [qk.categories, qk.allRevisions],
    onSuccess: onClose,
  });
  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={category ? t('edit') : t('new')}
      form={form}
      onSubmit={(v) => save.mutate(v)}
      pending={save.isPending}
      wide
    >
      <TranslationFields<FormInput>
        languages={languages}
        fields={[
          { name: 'name', label: t('name') },
          { name: 'description', label: t('descriptionField'), multiline: 3 },
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <FormField
          control={form.control}
          name="color"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('color')}</FormLabel>
              <div className="flex items-center gap-2">
                <FormControl>
                  <Input {...field} className="font-mono" />
                </FormControl>
                <input
                  type="color"
                  value={/^#[0-9a-f]{6}$/i.test(field.value) ? field.value : '#000000'}
                  onChange={(e) => field.onChange(e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded border"
                  aria-label={t('color')}
                />
              </div>
              <FieldMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="images.main"
          render={({ field }) => (
            <ImageUpload
              label={t('image')}
              value={field.value ?? null}
              onChange={(k) => field.onChange(k ?? undefined)}
              name={form.getValues('name.main') || 'category'}
            />
          )}
        />
      </div>
    </FormDialog>
  );
}
