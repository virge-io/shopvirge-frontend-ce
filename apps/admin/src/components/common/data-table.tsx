'use client';

import { Button } from '@shopvirge-ce/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@shopvirge-ce/ui/components/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@shopvirge-ce/ui/components/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@shopvirge-ce/ui/components/table';
import { cn } from '@shopvirge-ce/ui/lib/utils';
import {
  columnVisibilityFeature,
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type ColumnVisibilityState,
  type RowData,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Columns3 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

/**
 * TanStack Table 9 only ships the APIs of registered features. The back-office tables sort and
 * paginate in the browser (the data sets of one shop are small); filtering happens before the
 * data reaches the table, driven by URL state.
 */
export const adminTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
  columnVisibilityFeature,
});
export type AdminTableFeatures = typeof adminTableFeatures;
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- column value types differ per column
export type AdminColumn<T extends RowData> = ColumnDef<AdminTableFeatures, T, any>;
export const columnHelper = <T extends RowData>() => createColumnHelper<AdminTableFeatures, T>();

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- generics are part of the merged interface
  interface ColumnMeta<TFeatures, TData, TValue> {
    /** Label for the column visibility menu (headers may be components). */
    label?: string;
    className?: string;
  }
}

const PAGE_SIZES = [10, 25, 50, 100];

interface DataTableProps<T extends RowData> {
  data: T[];
  columns: AdminColumn<T>[];
  getRowId?: (row: T) => string;
  onRowClick?: (row: T) => void;
  initialSorting?: SortingState;
  initialVisibility?: ColumnVisibilityState;
  pageSize?: number;
  toolbar?: ReactNode;
  empty?: ReactNode;
}

export function DataTable<T extends RowData>({
  data,
  columns,
  getRowId,
  onRowClick,
  initialSorting = [],
  initialVisibility = {},
  pageSize = 25,
  toolbar,
  empty,
}: DataTableProps<T>) {
  const t = useTranslations('table');
  const table = useTable({
    features: adminTableFeatures,
    data,
    columns,
    ...(getRowId ? { getRowId: (row: T) => getRowId(row) } : {}),
    initialState: {
      sorting: initialSorting,
      columnVisibility: initialVisibility,
      pagination: { pageIndex: 0, pageSize },
    },
    autoResetPageIndex: true,
  });
  const { pageIndex, pageSize: size } = table.state.pagination;
  const total = table.getPrePaginatedRowModel().rows.length;
  const rows = table.getRowModel().rows;
  const hideable = table.getAllLeafColumns().filter((c) => c.getCanHide());

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-1 flex-wrap items-end gap-2">{toolbar}</div>
        {hideable.length ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Columns3 /> {t('columns')}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{t('showColumns')}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {hideable.map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={column.getIsVisible()}
                  onCheckedChange={(v) => column.toggleVisibility(Boolean(v))}
                  onSelect={(e) => e.preventDefault()}
                >
                  {column.columnDef.meta?.label ?? column.id}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <TableHead
                      key={header.id}
                      className={header.column.columnDef.meta?.className}
                      aria-sort={
                        header.column.getCanSort()
                          ? sorted === 'asc'
                            ? 'ascending'
                            : sorted === 'desc'
                              ? 'descending'
                              : 'none'
                          : undefined
                      }
                    >
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <button
                          type="button"
                          className="hover:bg-muted -ms-2 inline-flex items-center gap-1 rounded px-2 py-1"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          <table.FlexRender header={header} />
                          {sorted === 'asc' ? (
                            <ArrowUp className="size-3.5" />
                          ) : sorted === 'desc' ? (
                            <ArrowDown className="size-3.5" />
                          ) : (
                            <ArrowUpDown className="size-3.5 opacity-40" />
                          )}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((row) => (
                <TableRow
                  key={row.id}
                  className={cn(onRowClick && 'cursor-pointer')}
                  onClick={
                    onRowClick
                      ? (e) => {
                          // Let buttons, links and checkboxes inside the row do their own thing.
                          if (
                            (e.target as HTMLElement).closest(
                              'a,button,input,[role="checkbox"],[role="menuitem"]',
                            )
                          )
                            return;
                          onRowClick(row.original);
                        }
                      : undefined
                  }
                >
                  {row
                    .getAllCells()
                    .filter((c) => c.column.getIsVisible())
                    .map((cell) => (
                      <TableCell key={cell.id} className={cell.column.columnDef.meta?.className}>
                        <table.FlexRender cell={cell} />
                      </TableCell>
                    ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="text-muted-foreground h-24 text-center"
                >
                  {empty ?? t('noResults')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-3 text-sm">
        <span>
          {t('count', {
            from: total ? pageIndex * size + 1 : 0,
            to: Math.min(total, (pageIndex + 1) * size),
            total,
          })}
        </span>
        <div className="flex items-center gap-2">
          <Select value={String(size)} onValueChange={(v) => table.setPageSize(Number(v))}>
            <SelectTrigger size="sm" className="w-24" aria-label={t('pageSize')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {t('perPage', { count: n })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label={t('previous')}
          >
            <ChevronLeft className="rtl:rotate-180" />
          </Button>
          <span className="tabular-nums">
            {t('page', { page: pageIndex + 1, pages: Math.max(1, table.getPageCount()) })}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label={t('next')}
          >
            <ChevronRight className="rtl:rotate-180" />
          </Button>
        </div>
      </div>
    </div>
  );
}
