'use client';

import {
  round2,
  withoutVat,
  withVat,
  type LanguageSlot,
  type ShopLanguage,
} from '@shopvirge-ce/core';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  useFormField,
} from '@shopvirge-ce/ui/components/form';
import { Input } from '@shopvirge-ce/ui/components/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@shopvirge-ce/ui/components/select';
import { Switch } from '@shopvirge-ce/ui/components/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@shopvirge-ce/ui/components/tabs';
import { Textarea } from '@shopvirge-ce/ui/components/textarea';
import { cn } from '@shopvirge-ce/ui/lib/utils';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { useFormContext, type FieldPath, type FieldValues } from 'react-hook-form';

/** Shows the field's validation error. Schema messages are i18n keys (`validation.*`). */
export function FieldMessage({ className }: { className?: string }) {
  const { error, formMessageId } = useFormField();
  const t = useTranslations();
  if (!error?.message) return null;
  const message = String(error.message);
  const text = message.startsWith('validation.') ? t(message as 'validation.required') : message;
  return (
    <p
      id={formMessageId}
      data-slot="form-message"
      className={cn('text-destructive text-sm', className)}
    >
      {text}
    </p>
  );
}

interface BaseProps<T extends FieldValues> {
  name: FieldPath<T>;
  label: ReactNode;
  description?: ReactNode;
  className?: string;
}

export function TextField<T extends FieldValues>({
  name,
  label,
  description,
  className,
  multiline,
  ...input
}: BaseProps<T> & {
  multiline?: boolean | number;
  placeholder?: string;
  type?: string;
  autoFocus?: boolean;
}) {
  const { control } = useFormContext<T>();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            {multiline ? (
              <Textarea
                rows={typeof multiline === 'number' ? multiline : 4}
                {...field}
                value={field.value ?? ''}
                {...input}
              />
            ) : (
              <Input {...field} value={field.value ?? ''} {...input} />
            )}
          </FormControl>
          {description ? <FormDescription>{description}</FormDescription> : null}
          <FieldMessage />
        </FormItem>
      )}
    />
  );
}

const toNumber = (raw: string): number | null => {
  const normalized = raw.trim().replace(',', '.');
  if (normalized === '') return null;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
};

/** Number input bound to `number | null` (empty = null). Accepts both comma and dot decimals. */
export function NumberField<T extends FieldValues>({
  name,
  label,
  description,
  className,
  step = 'any',
  suffix,
}: BaseProps<T> & { step?: string; suffix?: ReactNode }) {
  const { control } = useFormContext<T>();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>{label}</FormLabel>
          <div className="flex items-center gap-2">
            <FormControl>
              <Input
                inputMode="decimal"
                step={step}
                value={field.value === null || field.value === undefined ? '' : String(field.value)}
                onChange={(e) => field.onChange(toNumber(e.target.value))}
                onBlur={field.onBlur}
                name={field.name}
                ref={field.ref}
              />
            </FormControl>
            {suffix ? (
              <span className="text-muted-foreground shrink-0 text-sm">{suffix}</span>
            ) : null}
          </div>
          {description ? <FormDescription>{description}</FormDescription> : null}
          <FieldMessage />
        </FormItem>
      )}
    />
  );
}

/**
 * Price stored without VAT, entered with or without VAT (the user picks). The other amount is
 * shown underneath, so it is always clear what the customer pays.
 */
export function PriceField<T extends FieldValues>({
  name,
  label,
  vatRate,
  inclVat,
  className,
}: BaseProps<T> & { vatRate: number; inclVat: boolean }) {
  const t = useTranslations('form');
  const { control } = useFormContext<T>();
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const exVat = field.value as number | null;
        const shown =
          exVat === null || exVat === undefined
            ? ''
            : String(inclVat ? withVat(exVat, vatRate) : exVat);
        return (
          <FormItem className={className}>
            <FormLabel>{label}</FormLabel>
            <FormControl>
              <Input
                inputMode="decimal"
                value={draft ?? shown}
                onChange={(e) => {
                  setDraft(e.target.value);
                  const n = toNumber(e.target.value);
                  field.onChange(n === null ? null : inclVat ? withoutVat(n, vatRate) : round2(n));
                }}
                onBlur={() => {
                  setDraft(null);
                  field.onBlur();
                }}
                name={field.name}
                ref={field.ref}
              />
            </FormControl>
            <FormDescription>
              {exVat === null || exVat === undefined
                ? t(inclVat ? 'enteredInclVat' : 'enteredExVat', { rate: vatRate })
                : inclVat
                  ? t('exVatIs', { amount: exVat.toFixed(2), rate: vatRate })
                  : t('inclVatIs', { amount: withVat(exVat, vatRate).toFixed(2), rate: vatRate })}
            </FormDescription>
            <FieldMessage />
          </FormItem>
        );
      }}
    />
  );
}

export function SwitchField<T extends FieldValues>({
  name,
  label,
  description,
  className,
}: BaseProps<T>) {
  const { control } = useFormContext<T>();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem
          className={cn('flex items-center justify-between gap-4 rounded-lg border p-3', className)}
        >
          <div className="space-y-0.5">
            <FormLabel>{label}</FormLabel>
            {description ? <FormDescription>{description}</FormDescription> : null}
          </div>
          <FormControl>
            <Switch checked={Boolean(field.value)} onCheckedChange={field.onChange} />
          </FormControl>
        </FormItem>
      )}
    />
  );
}

export function SelectField<T extends FieldValues>({
  name,
  label,
  description,
  className,
  options,
  placeholder,
  nullable,
}: BaseProps<T> & {
  options: { value: string; label: ReactNode }[];
  placeholder?: string;
  nullable?: string;
}) {
  const { control } = useFormContext<T>();
  const NONE = '__none__';
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>{label}</FormLabel>
          <Select
            value={field.value ?? (nullable ? NONE : undefined)}
            onValueChange={(v) => field.onChange(v === NONE ? null : v)}
          >
            <FormControl>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {nullable ? <SelectItem value={NONE}>{nullable}</SelectItem> : null}
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {description ? <FormDescription>{description}</FormDescription> : null}
          <FieldMessage />
        </FormItem>
      )}
    />
  );
}

/**
 * Translated text fields: one tab per shop language. The main language is required by the
 * schemas; other languages fall back to it on the storefront when left empty.
 */
export function TranslationFields<T extends FieldValues>({
  languages,
  fields,
}: {
  languages: ShopLanguage[];
  fields: {
    name: string;
    label: ReactNode;
    multiline?: boolean | number;
    description?: ReactNode;
  }[];
}) {
  const t = useTranslations('form');
  const { formState } = useFormContext<T>();
  const hasError = (slot: LanguageSlot) =>
    fields.some((f) => {
      const err = (formState.errors as Record<string, Record<string, unknown> | undefined>)[f.name];
      return Boolean(err?.[slot]);
    });
  if (languages.length <= 1) {
    return (
      <div className="space-y-4">
        {fields.map((f) => (
          <TextField<T>
            key={f.name}
            name={`${f.name}.main` as FieldPath<T>}
            label={f.label}
            multiline={f.multiline}
            description={f.description}
          />
        ))}
      </div>
    );
  }
  return (
    <Tabs defaultValue="main">
      <TabsList>
        {languages.map((l) => (
          <TabsTrigger
            key={l.slot}
            value={l.slot}
            className={cn(hasError(l.slot) && 'text-destructive')}
          >
            {l.name}
            {l.slot === 'main' ? (
              <span className="text-muted-foreground text-xs">({t('mainLanguage')})</span>
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>
      {languages.map((l) => (
        <TabsContent
          key={l.slot}
          value={l.slot}
          forceMount
          className="space-y-4 pt-2 data-[state=inactive]:hidden"
        >
          {l.slot !== 'main' ? (
            <p className="text-muted-foreground text-sm">{t('fallbackHint')}</p>
          ) : null}
          {fields.map((f) => (
            <TextField<T>
              key={f.name}
              name={`${f.name}.${l.slot}` as FieldPath<T>}
              label={f.label}
              multiline={f.multiline}
              description={f.description}
            />
          ))}
        </TabsContent>
      ))}
    </Tabs>
  );
}
