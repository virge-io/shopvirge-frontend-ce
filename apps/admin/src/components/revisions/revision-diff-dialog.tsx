'use client';

import { diffSnapshots, type Revision } from '@shopvirge-ce/core';
import { Button } from '@shopvirge-ce/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@shopvirge-ce/ui/components/dialog';
import { ScrollArea } from '@shopvirge-ce/ui/components/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@shopvirge-ce/ui/components/table';
import { useQuery } from '@tanstack/react-query';
import { GitCompare } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ErrorState, LoadingRows } from '@/components/common/query-state';
import { qk } from '@/hooks/queries';
import { useAdmin } from '@/lib/admin-context';

const show = (v: unknown) =>
  v === null || v === undefined || v === '' ? '—' : typeof v === 'string' ? v : JSON.stringify(v);

/** What changed in a revision compared with the revision before it (BF-27). */
export function RevisionDiffDialog({
  revision,
  previous,
}: {
  revision: Revision;
  previous: Revision | null;
}) {
  const t = useTranslations('revisions');
  const { api } = useAdmin();
  const [open, setOpen] = useState(false);
  const current = useQuery({
    queryKey: qk.revision(revision),
    queryFn: () => api.revisions.get(revision),
    enabled: open,
  });
  const before = useQuery({
    queryKey: qk.revision(previous ?? { id: 'none' }),
    queryFn: () => api.revisions.get(previous as Revision),
    enabled: open && Boolean(previous),
  });
  const loading = current.isPending || (Boolean(previous) && before.isPending);
  // Never diff against a snapshot that failed to load: that would show a false "no changes"
  // or treat every field as new.
  const error = current.error ?? (previous ? before.error : null);
  const retry = () => {
    if (current.isError) void current.refetch();
    if (previous && before.isError) void before.refetch();
  };
  const changes =
    !error && current.data ? diffSnapshots(before.data?.data ?? null, current.data.data) : [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <GitCompare /> {t('changes')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t('changesTitle', { no: revision.revisionNo })}</DialogTitle>
          <DialogDescription>
            {previous ? t('comparedWith', { no: previous.revisionNo }) : t('firstRevision')}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh]">
          {error ? (
            <ErrorState error={error} onRetry={retry} />
          ) : loading ? (
            <LoadingRows rows={4} />
          ) : changes.length === 0 ? (
            <p className="text-muted-foreground py-6 text-center text-sm">{t('noChanges')}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('field')}</TableHead>
                  <TableHead>{t('before')}</TableHead>
                  <TableHead>{t('after')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {changes.map((c) => (
                  <TableRow key={c.path}>
                    <TableCell className="font-mono text-xs">{c.path}</TableCell>
                    <TableCell className="text-muted-foreground decoration-destructive/50 max-w-64 text-sm break-words whitespace-pre-wrap line-through">
                      {show(c.before)}
                    </TableCell>
                    <TableCell className="max-w-64 text-sm break-words whitespace-pre-wrap">
                      {show(c.after)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
