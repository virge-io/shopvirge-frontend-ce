'use client';

import type { Attribute } from '@shopvirge-ce/core';
import { attributeFormSchema, type AttributeForm } from '@shopvirge-ce/core/schemas';
import { Badge } from '@shopvirge-ce/ui/components/badge';
import { Button } from '@shopvirge-ce/ui/components/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@shopvirge-ce/ui/components/card';
import { Input } from '@shopvirge-ce/ui/components/input';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { PageBody, PageHeader } from '@/components/common/page';
import { EmptyState, ErrorState, LoadingRows } from '@/components/common/query-state';
import { TextField, TranslationFields } from '@/components/form/fields';
import { FormDialog } from '@/components/form/form-dialog';
import { fromFormText } from '@/components/products/product-form-mapping';
import { qk, useAdminMutation, useAttributes, useShopLanguages } from '@/hooks/queries';
import { useAdmin } from '@/lib/admin-context';
import { RevisionHistoryDialog } from '@/components/revisions/revision-history-dialog';

type FormInput = z.input<typeof attributeFormSchema>;

/** Attributes and their options (e.g. Colour: green, blue), used for product filters on the storefront. */
export function AttributeList() {
  const t = useTranslations('attributes');
  const tc = useTranslations('common');
  const { api } = useAdmin();
  const attributes = useAttributes();
  const [editing, setEditing] = useState<Attribute | 'new' | null>(null);
  const remove = useAdminMutation({
    mutationFn: (id: string) => api.attributes.remove(id),
    invalidate: [qk.attributes, qk.trash, qk.allRevisions],
    success: t('deleted'),
  });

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
        {attributes.error ? (
          <ErrorState error={attributes.error} onRetry={() => attributes.refetch()} />
        ) : null}
        {attributes.isPending ? (
          <LoadingRows />
        ) : attributes.data?.length === 0 ? (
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
          <div className="grid gap-4 md:grid-cols-2">
            {attributes.data?.map((attr) => (
              <Card key={attr.id}>
                <CardHeader>
                  <CardTitle>
                    {attr.name.main}
                    {attr.unit ? (
                      <span className="text-muted-foreground font-normal"> ({attr.unit})</span>
                    ) : null}
                  </CardTitle>
                  <CardDescription>
                    <code className="text-xs">{attr.key}</code>
                  </CardDescription>
                  <CardAction className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => setEditing(attr)}
                      aria-label={tc('edit')}
                    >
                      <Pencil />
                    </Button>
                    <RevisionHistoryDialog
                      entityType="attribute"
                      entityId={attr.id}
                      name={attr.name.main}
                    />
                    <ConfirmDialog
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={tc('delete')}
                        >
                          <Trash2 />
                        </Button>
                      }
                      title={t('deleteTitle', { name: attr.name.main })}
                      description={t('deleteDescription')}
                      onConfirm={() => remove.mutate(attr.id)}
                    />
                  </CardAction>
                </CardHeader>
                <CardContent>
                  <OptionEditor attribute={attr} />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </PageBody>
      {editing ? (
        <AttributeDialog
          attribute={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </>
  );
}

function OptionEditor({ attribute }: { attribute: Attribute }) {
  const t = useTranslations('attributes');
  const { api } = useAdmin();
  const [value, setValue] = useState('');
  const add = useAdminMutation({
    mutationFn: (valueKey: string) => api.attributes.addOption(attribute.id, valueKey),
    invalidate: [qk.attributes],
    success: false,
    onSuccess: () => setValue(''),
  });
  const remove = useAdminMutation({
    mutationFn: (optionId: string) => api.attributes.removeOption(optionId),
    invalidate: [qk.attributes, qk.allProducts],
    success: false,
  });
  const trimmed = value.trim();
  const duplicate = attribute.options.some(
    (o) => o.valueKey.toLowerCase() === trimmed.toLowerCase(),
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {attribute.options.map((o) => (
          <Badge key={o.id} variant="secondary" className="gap-1 pe-1">
            {o.valueKey}
            <button
              type="button"
              className="hover:bg-background/60 rounded-full p-0.5"
              onClick={() => remove.mutate(o.id)}
              aria-label={t('removeOption', { value: o.valueKey })}
              disabled={remove.isPending}
            >
              <X className="size-3" />
            </button>
          </Badge>
        ))}
        {attribute.options.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t('noOptions')}</p>
        ) : null}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (trimmed && !duplicate) add.mutate(trimmed);
        }}
      >
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={t('newOption')}
          aria-label={t('newOption')}
          className="h-8"
          aria-invalid={duplicate || undefined}
        />
        <Button
          type="submit"
          size="sm"
          variant="outline"
          disabled={!trimmed || duplicate || add.isPending}
        >
          <Plus /> {t('addOption')}
        </Button>
      </form>
      {duplicate ? <p className="text-destructive text-sm">{t('duplicateOption')}</p> : null}
    </div>
  );
}

function AttributeDialog({
  attribute,
  onClose,
}: {
  attribute: Attribute | null;
  onClose: () => void;
}) {
  const t = useTranslations('attributes');
  const { api } = useAdmin();
  const languages = useShopLanguages();
  const form = useForm<FormInput, unknown, AttributeForm>({
    resolver: zodResolver(attributeFormSchema),
    defaultValues: {
      key: attribute?.key ?? '',
      unit: attribute?.unit ?? '',
      name: {
        main: attribute?.name.main ?? '',
        alt1: attribute?.name.alt1 ?? '',
        alt2: attribute?.name.alt2 ?? '',
      },
    },
  });
  const save = useAdminMutation({
    mutationFn: async (values: AttributeForm) => {
      const input = {
        key: values.key,
        unit: values.unit?.trim() || null,
        name: fromFormText(values.name),
      };
      if (attribute) await api.attributes.update(attribute.id, input);
      else await api.attributes.create(input);
    },
    invalidate: [qk.attributes, qk.allRevisions],
    onSuccess: onClose,
  });
  return (
    <FormDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={attribute ? t('edit') : t('new')}
      form={form}
      onSubmit={(v) => save.mutate(v)}
      pending={save.isPending}
    >
      <TranslationFields<FormInput>
        languages={languages}
        fields={[{ name: 'name', label: t('name') }]}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField<FormInput> name="key" label={t('key')} description={t('keyDescription')} />
        <TextField<FormInput> name="unit" label={t('unit')} description={t('unitDescription')} />
      </div>
    </FormDialog>
  );
}
