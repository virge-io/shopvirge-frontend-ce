'use client';

import type { CatalogFacet, CatalogSort } from '@shopvirge-ce/core';
import { Badge } from '@shopvirge-ce/ui/components/badge';
import { Button } from '@shopvirge-ce/ui/components/button';
import { Checkbox } from '@shopvirge-ce/ui/components/checkbox';
import { Label } from '@shopvirge-ce/ui/components/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@shopvirge-ce/ui/components/select';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@shopvirge-ce/ui/components/sheet';
import { SlidersHorizontal, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useQueryStates } from 'nuqs';
import { useTransition } from 'react';

import { catalogSearchParams } from '@/lib/search-params';

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

interface Props {
  sorts: readonly CatalogSort[];
  categories: FilterOption[] | null;
  tags: FilterOption[];
  facets: CatalogFacet[];
}

function useCatalogState() {
  const [isPending, startTransition] = useTransition();
  const [state, setState] = useQueryStates(catalogSearchParams, {
    shallow: false,
    startTransition,
    scroll: false,
  });
  /** Any filter change resets pagination to avoid empty pages. */
  type Patch = { [K in keyof typeof state]?: (typeof state)[K] | null };
  const update = (patch: Patch) => setState({ ...patch, page: null });
  return { state, update, isPending };
}

export function SortSelect({ sorts }: { sorts: readonly CatalogSort[] }) {
  const t = useTranslations('catalog');
  const { state, update } = useCatalogState();
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="sort" className="text-muted-foreground shrink-0 text-sm">
        {t('sort')}
      </Label>
      <Select value={state.sort} onValueChange={(v) => update({ sort: v as CatalogSort })}>
        <SelectTrigger id="sort" className="w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {sorts.map((s) => (
            <SelectItem key={s} value={s}>
              {t(`sorts.${s}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function CheckboxGroup({
  legend,
  options,
  selected,
  onChange,
}: {
  legend: string;
  options: FilterOption[];
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  if (!options.length) return null;
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      {options.map((o) => {
        const id = `${legend}-${o.value}`;
        const checked = selected.includes(o.value);
        return (
          <div key={o.value} className="flex items-center gap-2">
            <Checkbox
              id={id}
              checked={checked}
              onCheckedChange={(c) =>
                onChange(c ? [...selected, o.value] : selected.filter((v) => v !== o.value))
              }
            />
            <Label htmlFor={id} className="flex-1 cursor-pointer text-sm font-normal">
              {o.label}
            </Label>
            {o.count !== undefined ? (
              <span className="text-muted-foreground text-xs">{o.count}</span>
            ) : null}
          </div>
        );
      })}
    </fieldset>
  );
}

function FilterPanel({ categories, tags, facets }: Omit<Props, 'sorts'>) {
  const t = useTranslations('catalog');
  const { state, update, isPending } = useCatalogState();
  const active = state.category.length + state.tag.length + state.attr.length;
  return (
    <div className="space-y-6" aria-busy={isPending}>
      {active > 0 ? (
        <Button
          variant="ghost"
          size="sm"
          className="-ms-2"
          onClick={() => update({ category: null, tag: null, attr: null })}
        >
          <X className="size-4" aria-hidden /> {t('clearFilters')}
        </Button>
      ) : null}
      {categories ? (
        <CheckboxGroup
          legend={t('category')}
          options={categories}
          selected={state.category}
          onChange={(v) => update({ category: v })}
        />
      ) : null}
      {facets.map((f) => (
        <CheckboxGroup
          key={f.id}
          legend={f.unit ? `${f.label} (${f.unit})` : f.label}
          options={f.options.map((o) => ({ value: o.id, label: o.label, count: o.count }))}
          selected={state.attr}
          onChange={(v) => update({ attr: v })}
        />
      ))}
      <CheckboxGroup
        legend={t('tags')}
        options={tags}
        selected={state.tag}
        onChange={(v) => update({ tag: v })}
      />
    </div>
  );
}

/** Desktop sidebar + mobile sheet with the same filters (SF-08, SF-09). */
export function CatalogFilters(props: Omit<Props, 'sorts'>) {
  const t = useTranslations('catalog');
  const { state } = useCatalogState();
  const active = state.category.length + state.tag.length + state.attr.length;
  return (
    <>
      <aside className="hidden w-60 shrink-0 lg:block" aria-label={t('filters')}>
        <FilterPanel {...props} />
      </aside>
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" size="sm" className="lg:hidden">
            <SlidersHorizontal className="size-4" aria-hidden /> {t('filters')}
            {active ? <Badge variant="secondary">{active}</Badge> : null}
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-80 overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{t('filters')}</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-6">
            <FilterPanel {...props} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
