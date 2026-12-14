'use client';

import type { ShopConfigurationDocument } from '@shopvirge-ce/core';
import { shopConfigSchema, type ShopConfigForm } from '@shopvirge-ce/core/schemas';
import { Alert, AlertDescription, AlertTitle } from '@shopvirge-ce/ui/components/alert';
import { Badge } from '@shopvirge-ce/ui/components/badge';
import { Button } from '@shopvirge-ce/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@shopvirge-ce/ui/components/card';
import { Form, FormField } from '@shopvirge-ce/ui/components/form';
import { Label } from '@shopvirge-ce/ui/components/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@shopvirge-ce/ui/components/select';
import { Switch } from '@shopvirge-ce/ui/components/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@shopvirge-ce/ui/components/tabs';
import { zodResolver } from '@hookform/resolvers/zod';
import { CircleCheck, CreditCard, Loader2, Save, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { PageBody, PageHeader } from '@/components/common/page';
import { ErrorState, LoadingRows } from '@/components/common/query-state';
import { NumberField, SwitchField, TextField } from '@/components/form/fields';
import { ImageUpload } from '@/components/form/image-field';
import { qk, useAdminMutation, useShopConfig } from '@/hooks/queries';
import { useUnsavedChangesWarning } from '@/hooks/use-unsaved-changes';
import { useAdmin } from '@/lib/admin-context';

import {
  ALT_SLOTS,
  duplicateProductName,
  emptyLanguage,
  englishLanguageName,
  fromConfigForm,
  LANGUAGE_CODES,
  STATIC_TEXTS,
  TOGGLES,
  toConfigForm,
} from './settings-mapping';

type FormInput = z.input<typeof shopConfigSchema>;

const SECTIONS = [
  'general',
  'languages',
  'texts',
  'contact',
  'storefront',
  'shipping',
  'analytics',
  'payments',
] as const;

/** Shop configuration (BF-09, BF-21): validated with the shared zod schema before it is saved. */
export function SettingsEditor() {
  const t = useTranslations('settings');
  const config = useShopConfig();
  if (config.error) {
    return (
      <>
        <PageHeader title={t('title')} />
        <PageBody>
          <ErrorState error={config.error} onRetry={() => config.refetch()} />
        </PageBody>
      </>
    );
  }
  if (!config.data) {
    return (
      <>
        <PageHeader title={t('title')} />
        <PageBody>
          <LoadingRows rows={12} />
        </PageBody>
      </>
    );
  }
  return <SettingsForm key={config.data.version} doc={config.data} />;
}

function SettingsForm({ doc }: { doc: ShopConfigurationDocument }) {
  const t = useTranslations('settings');
  const tc = useTranslations('common');
  const { api } = useAdmin();
  const form = useForm<FormInput, unknown, ShopConfigForm>({
    resolver: zodResolver(shopConfigSchema),
    defaultValues: toConfigForm(doc.config),
  });
  const { isDirty } = form.formState;
  useUnsavedChangesWarning(isDirty);

  const save = useAdminMutation({
    mutationFn: (values: ShopConfigForm) =>
      api.config.update(fromConfigForm(values, doc.config), doc.version),
    invalidate: [qk.config],
    success: false,
    onSuccess: () => toast.success(t('saved')),
  });
  const duplicateName = duplicateProductName(save.error);

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(
          (v) => save.mutate(v),
          () => toast.error(t('invalid')),
        )}
        noValidate
      >
        <PageHeader
          title={t('title')}
          description={t('description')}
          actions={
            <Button type="submit" size="sm" disabled={save.isPending || !isDirty}>
              {save.isPending ? <Loader2 className="animate-spin" /> : <Save />}{' '}
              {save.isPending ? tc('saving') : tc('save')}
            </Button>
          }
        />
        <PageBody className="lg:grid lg:grid-cols-[12rem_1fr] lg:gap-8 lg:space-y-0">
          <nav aria-label={t('sections')} className="hidden lg:block">
            <ul className="sticky top-20 space-y-1 text-sm">
              {SECTIONS.map((s) => (
                <li key={s}>
                  <a
                    href={`#${s}`}
                    className="text-muted-foreground hover:bg-muted hover:text-foreground block rounded px-2 py-1"
                  >
                    {t(`section.${s}.title`)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="space-y-6">
            {duplicateName ? (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>{t('duplicateNamesTitle')}</AlertTitle>
                <AlertDescription className="flex flex-wrap items-center gap-3">
                  {t('duplicateNamesDescription', { name: duplicateName })}
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/products?q=${encodeURIComponent(duplicateName)}`}>
                      {t('duplicateNamesShow')}
                    </Link>
                  </Button>
                </AlertDescription>
              </Alert>
            ) : null}

            <Section id="general">
              <TextField<FormInput> name="short_shop_name" label={t('shopName')} />
              <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
                <FormField
                  control={form.control}
                  name="logo"
                  render={({ field }) => (
                    <ImageUpload
                      label={t('logo')}
                      value={field.value || null}
                      onChange={(k) => field.onChange(k ?? '')}
                      name="logo"
                    />
                  )}
                />
                <FormField
                  control={form.control}
                  name="main_banner"
                  render={({ field }) => (
                    <ImageUpload
                      label={t('banner')}
                      aspect="wide"
                      value={field.value || null}
                      onChange={(k) => field.onChange(k ?? '')}
                      name="banner"
                    />
                  )}
                />
              </div>
            </Section>

            <Section id="languages">
              <LanguageSettings
                control={form.control}
                setValue={form.setValue}
                getValues={form.getValues}
              />
            </Section>

            <Section id="texts">
              <StaticTexts control={form.control} />
            </Section>

            <Section id="contact">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField<FormInput> name="contact.company" label={t('company')} />
                <TextField<FormInput> name="contact.email" label={t('email')} type="email" />
                <TextField<FormInput> name="contact.phone" label={t('phone')} />
                <TextField<FormInput>
                  name="contact.website"
                  label={t('website')}
                  placeholder="https://"
                />
                <TextField<FormInput> name="contact.address" label={t('address')} />
                <div className="grid grid-cols-[8rem_1fr] gap-2">
                  <TextField<FormInput> name="contact.zip_code" label={t('zipCode')} />
                  <TextField<FormInput> name="contact.city" label={t('city')} />
                </div>
              </div>
              <p className="pt-2 text-sm font-medium">{t('socials')}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {(['instagram', 'facebook', 'twitter', 'linkedin', 'tiktok'] as const).map((s) => (
                  <TextField<FormInput>
                    key={s}
                    name={`contact.${s}`}
                    label={t(`social.${s}`)}
                    placeholder="https://"
                  />
                ))}
              </div>
            </Section>

            <Section id="storefront">
              <div className="grid gap-3 sm:grid-cols-2">
                {TOGGLES.map((k) => (
                  <SwitchField<FormInput>
                    key={k}
                    name={`toggles.${k}`}
                    label={t(`toggle.${k}.label`)}
                    description={t(`toggle.${k}.description`)}
                  />
                ))}
              </div>
            </Section>

            <Section id="shipping">
              <SwitchField<FormInput> name="shipping.enabled" label={t('shippingEnabled')} />
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField<FormInput>
                  name="shipping.fixed_fee"
                  label={t('shippingFee')}
                  suffix="EUR"
                />
                <NumberField<FormInput>
                  name="shipping.free_shipping_above_amount"
                  label={t('freeAbove')}
                  suffix="EUR"
                />
              </div>
              <SwitchField<FormInput>
                name="shipping.free_shipping_above_enabled"
                label={t('freeAboveEnabled')}
              />
            </Section>

            <Section id="analytics">
              <TextField<FormInput>
                name="google_analytics_id"
                label={t('gaId')}
                placeholder="G-XXXXXXXXXX"
                description={t('gaDescription')}
              />
            </Section>

            <Section id="payments">
              {doc.stripePublicKey ? (
                <Alert>
                  <CircleCheck />
                  <AlertTitle className="flex items-center gap-2">
                    {t('stripeConfigured')}{' '}
                    <Badge variant="outline" className="font-mono">
                      {doc.stripePublicKey.slice(0, 12)}…
                    </Badge>
                  </AlertTitle>
                  <AlertDescription>{t('stripeKeysHint')}</AlertDescription>
                </Alert>
              ) : (
                <Alert>
                  <CreditCard />
                  <AlertTitle>{t('stripeMissing')}</AlertTitle>
                  <AlertDescription>{t('stripeKeysHint')}</AlertDescription>
                </Alert>
              )}
            </Section>
          </div>
        </PageBody>
      </form>
    </Form>
  );
}

function Section({ id, children }: { id: (typeof SECTIONS)[number]; children: ReactNode }) {
  const t = useTranslations('settings');
  return (
    <Card id={id} className="scroll-mt-20">
      <CardHeader>
        <CardTitle>{t(`section.${id}.title`)}</CardTitle>
        <CardDescription>{t(`section.${id}.description`)}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

type FormApi = ReturnType<typeof useForm<FormInput, unknown, ShopConfigForm>>;

function LanguageSettings({
  control,
  setValue,
  getValues,
}: Pick<FormApi, 'control' | 'setValue' | 'getValues'>) {
  const t = useTranslations('settings');
  const [alt1Enabled, alt2Enabled, mainName] = useWatch({
    control,
    name: [
      'toggles.language_alt1_enabled',
      'toggles.language_alt2_enabled',
      'languages.main.language_name',
    ],
  });
  const enabled = { alt1: Boolean(alt1Enabled), alt2: Boolean(alt2Enabled) };
  const languageSelect = (slot: 'main' | 'alt1' | 'alt2', disabled = false) => (
    <FormField
      control={control}
      name={`languages.${slot}.language_name`}
      render={({ field }) => (
        <Select value={field.value || undefined} onValueChange={field.onChange} disabled={disabled}>
          <SelectTrigger className="w-56" aria-label={t('languageFor', { slot })}>
            <SelectValue placeholder={t('chooseLanguage')} />
          </SelectTrigger>
          <SelectContent>
            {[
              ...new Set([
                ...(field.value ? [field.value] : []),
                ...LANGUAGE_CODES.map(englishLanguageName),
              ]),
            ].map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
        <div>
          <p className="font-medium">{t('mainLanguage')}</p>
          <p className="text-muted-foreground text-sm">{t('mainLanguageDescription')}</p>
        </div>
        {languageSelect('main')}
      </div>
      {ALT_SLOTS.map((slot, i) => (
        <div
          key={slot}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
        >
          <div className="flex items-center gap-3">
            <Switch
              id={`enable-${slot}`}
              checked={enabled[slot]}
              disabled={slot === 'alt2' && !enabled.alt1 && !enabled.alt2}
              onCheckedChange={(on) => {
                if (on && !getValues(`languages.${slot}`))
                  setValue(
                    `languages.${slot}`,
                    emptyLanguage(getValues('languages.main.menu_items')),
                    { shouldDirty: true },
                  );
                setValue(`toggles.language_${slot}_enabled`, on, { shouldDirty: true });
              }}
            />
            <Label htmlFor={`enable-${slot}`}>{t('extraLanguage', { n: i + 1 })}</Label>
          </div>
          {enabled[slot] ? languageSelect(slot) : null}
        </div>
      ))}
      {!mainName ? <p className="text-destructive text-sm">{t('mainLanguageRequired')}</p> : null}
    </div>
  );
}

function StaticTexts({ control }: { control: FormApi['control'] }) {
  const t = useTranslations('settings');
  const [alt1Enabled, alt2Enabled, mainName, alt1Name, alt2Name] = useWatch({
    control,
    name: [
      'toggles.language_alt1_enabled',
      'toggles.language_alt2_enabled',
      'languages.main.language_name',
      'languages.alt1.language_name',
      'languages.alt2.language_name',
    ],
  });
  const slots = [
    { slot: 'main' as const, name: mainName || t('mainLanguage') },
    ...(alt1Enabled
      ? [{ slot: 'alt1' as const, name: alt1Name || t('extraLanguage', { n: 1 }) }]
      : []),
    ...(alt2Enabled
      ? [{ slot: 'alt2' as const, name: alt2Name || t('extraLanguage', { n: 2 }) }]
      : []),
  ];
  return (
    <Tabs defaultValue="main">
      {slots.length > 1 ? (
        <TabsList>
          {slots.map((s) => (
            <TabsTrigger key={s.slot} value={s.slot}>
              {s.name}
            </TabsTrigger>
          ))}
        </TabsList>
      ) : null}
      {slots.map((s) => (
        <TabsContent
          key={s.slot}
          value={s.slot}
          forceMount
          className="space-y-4 pt-2 data-[state=inactive]:hidden"
        >
          {STATIC_TEXTS.map((key) => (
            <TextField<FormInput>
              key={key}
              name={`languages.${s.slot}.static_texts.${key}`}
              label={t(`text.${key}`)}
              multiline={key === 'about' ? 6 : 8}
              description={key === 'about' ? t('markdownHint') : t('legalHint')}
            />
          ))}
        </TabsContent>
      ))}
    </Tabs>
  );
}
