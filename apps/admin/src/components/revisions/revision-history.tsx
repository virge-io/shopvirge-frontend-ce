'use client';

import type { RestoreResult, Revision, RevisionEntityType } from '@shopvirge-ce/core';
import { Badge } from '@shopvirge-ce/ui/components/badge';
import { Button } from '@shopvirge-ce/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@shopvirge-ce/ui/components/card';
import { RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { ErrorState, LoadingRows } from '@/components/common/query-state';
import { qk, useAdminMutation, useEntityRevisions } from '@/hooks/queries';
import { useFormat } from '@/hooks/use-format';
import { useAdmin } from '@/lib/admin-context';

import { RevisionDiffDialog } from './revision-diff-dialog';

/** Revision label for who made a change: API key, user, or the system. */
export function useActorLabel() {
  const t = useTranslations('revisions');
  return (createdBy: string | null) => {
    if (!createdBy) return t('system');
    if (createdBy.startsWith('api_key:')) return t('apiKey');
    if (createdBy.startsWith('cognito:')) return t('user');
    return createdBy;
  };
}

export function useRestoreFeedback() {
  const t = useTranslations('revisions');
  return (result: RestoreResult) => {
    if (!result.restored) toast.info(t('nothingToRestore'));
    else if (result.warnings.length || result.skippedFields.length || result.unresolved.length)
      toast.warning(t('restoredWithWarnings'), {
        description:
          [
            ...result.warnings,
            ...result.unresolved.map((u) => `${u.kind}: ${u.name ?? u.id ?? '?'}`),
          ].join(' · ') || undefined,
      });
    else toast.success(t('restored', { no: result.newRevisionNo ?? '' }));
  };
}

/** Change history of one entity with diffs and restore (BF-27). */
export function RevisionHistory({
  entityType,
  entityId,
  plain = false,
}: {
  entityType: RevisionEntityType;
  entityId: string;
  /** Without the card and its heading, e.g. inside a dialog that has its own title. */
  plain?: boolean;
}) {
  const t = useTranslations('revisions');
  const { api } = useAdmin();
  const fmt = useFormat();
  const actor = useActorLabel();
  const feedback = useRestoreFeedback();
  const revisions = useEntityRevisions(entityType, entityId);

  const restore = useAdminMutation({
    mutationFn: (rev: Revision) => api.revisions.restore(entityType, entityId, rev.revisionNo),
    invalidate: [
      qk.allRevisions,
      qk.allProducts,
      qk.categories,
      qk.tags,
      qk.attributes,
      ...(entityType === 'product' ? [qk.product(entityId)] : []),
    ],
    success: false,
    onSuccess: feedback,
  });

  const list = [...(revisions.data ?? [])].sort((a, b) => b.revisionNo - a.revisionNo);

  const body = (
    <>
      {revisions.error ? (
        <ErrorState error={revisions.error} onRetry={() => revisions.refetch()} />
      ) : null}
      {revisions.isPending ? (
        <LoadingRows rows={3} />
      ) : list.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t('noHistory')}</p>
      ) : (
        <ol className="divide-y">
          {list.map((rev, i) => (
            <li key={rev.id} className="flex flex-wrap items-center gap-2 py-2">
              <span className="text-muted-foreground w-10 font-mono text-sm">
                #{rev.revisionNo}
              </span>
              <Badge variant="outline">
                {t(
                  `action.${(['create', 'update', 'delete', 'restore', 'baseline'] as const).find((a) => a === rev.action) ?? 'update'}`,
                )}
              </Badge>
              <span className="min-w-0 flex-1 truncate text-sm">
                {actor(rev.createdBy)} · {fmt.dateTime(rev.createdAt)}
              </span>
              <RevisionDiffDialog revision={rev} previous={list[i + 1] ?? null} />
              {i > 0 ? (
                <ConfirmDialog
                  trigger={
                    <Button variant="ghost" size="sm" disabled={restore.isPending}>
                      <RotateCcw /> {t('restore')}
                    </Button>
                  }
                  title={t('restoreTitle', { no: rev.revisionNo })}
                  description={t('restoreDescription')}
                  confirmLabel={t('restore')}
                  destructive={false}
                  onConfirm={() => restore.mutate(rev)}
                />
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </>
  );
  if (plain) return body;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('history')}</CardTitle>
        <CardDescription>{t('historyDescription')}</CardDescription>
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}
