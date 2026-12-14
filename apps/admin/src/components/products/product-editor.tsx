'use client';

import { slugify, TAX_CATEGORIES, translate } from '@shopvirge-ce/core';
import { productFormSchema, type ProductForm } from '@shopvirge-ce/core/schemas';
import { Button } from '@shopvirge-ce/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@shopvirge-ce/ui/components/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from '@shopvirge-ce/ui/components/form';
import { Input } from '@shopvirge-ce/ui/components/input';
import { Label } from '@shopvirge-ce/ui/components/label';
import { Switch } from '@shopvirge-ce/ui/components/switch';
import { Toggle } from '@shopvirge-ce/ui/components/toggle';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ArrowRight, ExternalLink, Loader2, Save, Star, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useForm, useWatch, type Control } from 'react-hook-form';
import type { z } from 'zod';

import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { PageBody, PageHeader } from '@/components/common/page';
import { ErrorState, LoadingRows } from '@/components/common/query-state';
import {
  FieldMessage,
  NumberField,
  PriceField,
  SelectField,
  SwitchField,
  TextField,
  TranslationFields,
} from '@/components/form/fields';
import { ImageUpload } from '@/components/form/image-field';
import { RevisionHistory } from '@/components/revisions/revision-history';
import {
  qk,
  useAdminMutation,
  useAttributes,
  useCategories,
  useProduct,
  useShop,
  useShopLanguages,
  useTags,
} from '@/hooks/queries';
import { useUnsavedChangesWarning } from '@/hooks/use-unsaved-changes';
import { useAdmin } from '@/lib/admin-context';

import {
  emptyProductForm,
  IMAGE_SLOTS,
  moveImage,
  toProductForm,
  toProductInput,
} from './product-form-mapping';

type FormInput = z.input<typeof productFormSchema>;

/** Selected tags/options must stand out clearly, not only as a faint background. */
const SELECTED =
  'data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground';

export function ProductEditor({ productId }: { productId: string | null }) {
  const t = useTranslations('products');
  const existing = useProduct(productId);

  if (productId && existing.error) {
    return (
      <>
        <PageHeader title={t('edit')} />
        <PageBody>
          <ErrorState error={existing.error} onRetry={() => existing.refetch()} />
        </PageBody>
      </>
    );
  }
  if (productId && !existing.data) {
    return (
      <>
        <PageHeader title={t('edit')} />
        <PageBody>
          <LoadingRows rows={10} />
        </PageBody>
      </>
    );
  }
  const initial = existing.data
    ? toProductForm(existing.data.product, existing.data.tagIds, existing.data.attributeOptionIds)
    : emptyProductForm();
  return (
    <ProductFormView
      key={productId ?? 'new'}
      productId={productId}
      initial={initial}
      shortId={existing.data?.product.shortId ?? null}
    />
  );
}

function ProductFormView({
  productId,
  initial,
  shortId,
}: {
  productId: string | null;
  initial: ProductForm;
  shortId: string | null;
}) {
  const t = useTranslations('products');
  const tTax = useTranslations('tax');
  const tc = useTranslations('common');
  const router = useRouter();
  const { api, storefrontUrl } = useAdmin();
  const languages = useShopLanguages();
  const shop = useShop();
  const categories = useCategories();
  const [inclVat, setInclVat] = useState(false);

  const form = useForm<FormInput, unknown, ProductForm>({
    resolver: zodResolver(productFormSchema),
    defaultValues: initial,
  });
  const { isDirty } = form.formState;
  useUnsavedChangesWarning(isDirty);
  useEffect(() => form.reset(initial), [initial, form]);

  const taxCategory = useWatch({
    control: form.control,
    name: 'taxCategory',
  }) as ProductForm['taxCategory'];
  const productName = useWatch({ control: form.control, name: 'name.main' });
  const vatRate =
    shop.data?.vatRates[taxCategory as keyof NonNullable<typeof shop.data>['vatRates']] ?? 0;

  const save = useAdminMutation({
    mutationFn: async (values: ProductForm) => {
      const input = toProductInput(values);
      const id = productId ?? (await api.products.create(input));
      if (productId) await api.products.update(id, input);
      await Promise.all([
        api.products.setTags(id, values.tagIds),
        api.products.setAttributeOptions(id, values.attributeOptionIds),
      ]);
      return id;
    },
    invalidate: [qk.allProducts, qk.allRevisions, ...(productId ? [qk.product(productId)] : [])],
    onSuccess: (id, values) => {
      form.reset(values);
      if (!productId) router.replace(`/products/${id}`);
    },
  });

  const remove = useAdminMutation({
    mutationFn: () => api.products.remove(productId as string),
    invalidate: [qk.allProducts, qk.trash, qk.allRevisions],
    success: t('deleted'),
    onSuccess: () => {
      form.reset(initial);
      router.push('/products');
    },
  });

  // Same handle as the storefront (SKU, else short id, else id); the storefront redirects to the canonical slug.
  const handle = initial.sku || shortId || productId;
  const shopLink =
    productId && handle
      ? `${storefrontUrl}/${languages[0]?.locale ?? 'en'}/p/${encodeURIComponent(handle)}/${slugify(initial.name.main) || 'product'}`
      : null;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((values) => save.mutate(values))} noValidate>
        <PageHeader
          title={productId ? initial.name.main || t('edit') : t('new')}
          description={productId ? t('editDescription') : t('newDescription')}
          actions={
            <>
              {shopLink ? (
                <Button type="button" variant="ghost" size="sm" asChild>
                  <a href={shopLink} target="_blank" rel="noreferrer">
                    <ExternalLink /> <span className="hidden sm:inline">{t('viewInShop')}</span>
                  </a>
                </Button>
              ) : null}
              {productId ? (
                <ConfirmDialog
                  trigger={
                    <Button type="button" variant="outline" size="sm" disabled={remove.isPending}>
                      <Trash2 /> <span className="hidden sm:inline">{tc('delete')}</span>
                    </Button>
                  }
                  title={t('deleteTitle')}
                  description={t('deleteDescription')}
                  onConfirm={() => remove.mutate(undefined)}
                />
              ) : null}
              <Button
                type="submit"
                size="sm"
                disabled={save.isPending || (!isDirty && Boolean(productId))}
              >
                {save.isPending ? <Loader2 className="animate-spin" /> : <Save />}{' '}
                {save.isPending ? tc('saving') : tc('save')}
              </Button>
            </>
          }
        />
        <PageBody>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>{t('content')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <TranslationFields<FormInput>
                    languages={languages}
                    fields={[
                      { name: 'name', label: t('name') },
                      { name: 'descriptionShort', label: t('descriptionShort'), multiline: 2 },
                      {
                        name: 'description',
                        label: t('description'),
                        multiline: 8,
                        description: t('markdownHint'),
                      },
                    ]}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{t('images')}</CardTitle>
                  <CardDescription>{t('imagesDescription')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {Array.from({ length: IMAGE_SLOTS }, (_, i) => (
                      <FormField
                        key={i}
                        control={form.control}
                        name={`images.${i}`}
                        render={({ field }) => (
                          <ImageUpload
                            label={i === 0 ? t('mainImage') : t('imageN', { n: i + 1 })}
                            value={field.value ?? null}
                            onChange={(key) => field.onChange(key)}
                            name={productName || 'product'}
                            toolbar={
                              field.value ? (
                                <ImageOrderControls
                                  index={i}
                                  last={IMAGE_SLOTS - 1}
                                  onMove={(to) =>
                                    form.setValue(
                                      'images',
                                      moveImage(form.getValues('images') ?? [], i, to),
                                      { shouldDirty: true },
                                    )
                                  }
                                />
                              ) : null
                            }
                          />
                        )}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <CardTitle>{t('pricing')}</CardTitle>
                    <CardDescription>{t('pricingDescription')}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch id="incl-vat" checked={inclVat} onCheckedChange={setInclVat} />
                    <Label htmlFor="incl-vat">{t('enterInclVat')}</Label>
                  </div>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <SelectField<FormInput>
                    name="taxCategory"
                    label={t('taxCategory')}
                    options={TAX_CATEGORIES.map((c) => ({
                      value: c,
                      label: shop.data ? `${tTax(c)} (${shop.data.vatRates[c]}%)` : tTax(c),
                    }))}
                  />
                  <PriceField<FormInput>
                    name="priceExVat"
                    label={t('price')}
                    vatRate={vatRate}
                    inclVat={inclVat}
                  />
                  <PriceField<FormInput>
                    name="recurringMonthlyExVat"
                    label={t('recurringMonthly')}
                    vatRate={vatRate}
                    inclVat={inclVat}
                  />
                  <PriceField<FormInput>
                    name="recurringYearlyExVat"
                    label={t('recurringYearly')}
                    vatRate={vatRate}
                    inclVat={inclVat}
                  />
                  <PriceField<FormInput>
                    name="discountedPriceExVat"
                    label={t('discountedPrice')}
                    vatRate={vatRate}
                    inclVat={inclVat}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <TextField<FormInput>
                      name="discountedFrom"
                      label={t('discountFrom')}
                      type="date"
                    />
                    <TextField<FormInput> name="discountedTo" label={t('discountTo')} type="date" />
                  </div>
                </CardContent>
              </Card>

              {productId ? <RevisionHistory entityType="product" entityId={productId} /> : null}
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>{t('organisation')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <SelectField<FormInput>
                    name="categoryId"
                    label={t('category')}
                    nullable={t('noCategory')}
                    options={(categories.data ?? []).map((c) => ({
                      value: c.id,
                      label: translate(c.name, 'main'),
                    }))}
                  />
                  <TextField<FormInput>
                    name="sku"
                    label={t('sku')}
                    description={t('skuDescription')}
                  />
                  <TagPicker control={form.control} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{t('availability')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <NumberField<FormInput>
                    name="stock"
                    label={t('stock')}
                    step="1"
                    description={t('stockDescription')}
                  />
                  <SwitchField<FormInput>
                    name="featured"
                    label={t('featured')}
                    description={t('featuredDescription')}
                  />
                  <SwitchField<FormInput>
                    name="isNew"
                    label={t('new')}
                    description={t('newDescriptionFlag')}
                  />
                  <SwitchField<FormInput> name="shippable" label={t('shippable')} />
                  <SwitchField<FormInput>
                    name="maxOne"
                    label={t('maxOne')}
                    description={t('maxOneDescription')}
                  />
                </CardContent>
              </Card>

              <AttributePicker control={form.control} />
            </div>
          </div>
        </PageBody>
      </form>
    </Form>
  );
}

function TagPicker({ control }: { control: Control<FormInput, unknown, ProductForm> }) {
  const t = useTranslations('products');
  const tags = useTags();
  return (
    <FormField
      control={control}
      name="tagIds"
      render={({ field }) => {
        const selected = new Set(field.value ?? []);
        return (
          <FormItem>
            <FormLabel>{t('tags')}</FormLabel>
            <div className="flex flex-wrap gap-1.5">
              {(tags.data ?? []).map((tag) => (
                <Toggle
                  key={tag.id}
                  size="sm"
                  variant="outline"
                  className={SELECTED}
                  pressed={selected.has(tag.id)}
                  onPressedChange={(on) =>
                    field.onChange(
                      on ? [...selected, tag.id] : [...selected].filter((id) => id !== tag.id),
                    )
                  }
                >
                  {tag.name.main}
                </Toggle>
              ))}
              {tags.data?.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  {t('noTags')}{' '}
                  <Link href="/tags" className="underline">
                    {t('manageTags')}
                  </Link>
                </p>
              ) : null}
            </div>
            <FieldMessage />
          </FormItem>
        );
      }}
    />
  );
}

function AttributePicker({ control }: { control: Control<FormInput, unknown, ProductForm> }) {
  const t = useTranslations('products');
  const attributes = useAttributes();
  if (!attributes.data?.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('attributes')}</CardTitle>
        <CardDescription>{t('attributesDescription')}</CardDescription>
      </CardHeader>
      <CardContent>
        <FormField
          control={control}
          name="attributeOptionIds"
          render={({ field }) => {
            const selected = new Set(field.value ?? []);
            return (
              <div className="space-y-4">
                {attributes.data.map((attr) => (
                  <FormItem key={attr.id}>
                    <FormLabel>
                      {attr.name.main}
                      {attr.unit ? (
                        <span className="text-muted-foreground"> ({attr.unit})</span>
                      ) : null}
                    </FormLabel>
                    <FormControl>
                      <div className="flex flex-wrap gap-1.5">
                        {attr.options.map((o) => (
                          <Toggle
                            key={o.id}
                            size="sm"
                            variant="outline"
                            className={SELECTED}
                            pressed={selected.has(o.id)}
                            onPressedChange={(on) =>
                              field.onChange(
                                on
                                  ? [...selected, o.id]
                                  : [...selected].filter((id) => id !== o.id),
                              )
                            }
                          >
                            {o.valueKey}
                          </Toggle>
                        ))}
                        {attr.options.length === 0 ? (
                          <Input disabled placeholder={t('noOptions')} className="h-8" />
                        ) : null}
                      </div>
                    </FormControl>
                  </FormItem>
                ))}
              </div>
            );
          }}
        />
      </CardContent>
    </Card>
  );
}

/** Keyboard- and touch-friendly controls to reorder product images (BF-31). */
function ImageOrderControls({
  index,
  last,
  onMove,
}: {
  index: number;
  last: number;
  onMove: (to: number) => void;
}) {
  const t = useTranslations('products');
  const n = index + 1;
  return (
    <div className="flex justify-center gap-1">
      {index > 0 ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          onClick={() => onMove(0)}
          aria-label={t('makeMainImage', { n })}
          title={t('makeMainImage', { n })}
        >
          <Star />
        </Button>
      ) : null}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-7"
        disabled={index === 0}
        onClick={() => onMove(index - 1)}
        aria-label={t('moveImageEarlier', { n })}
        title={t('moveImageEarlier', { n })}
      >
        <ArrowLeft className="rtl:rotate-180" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-7"
        disabled={index === last}
        onClick={() => onMove(index + 1)}
        aria-label={t('moveImageLater', { n })}
        title={t('moveImageLater', { n })}
      >
        <ArrowRight className="rtl:rotate-180" />
      </Button>
    </div>
  );
}
