'use client';

import type { RevisionEntityType } from '@shopvirge-ce/core';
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
import { History } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { RevisionHistory } from './revision-history';

/**
 * History button for entities edited in a list (categories, tags, attributes): opens their
 * revisions with diffs and restore (BF-27). Revisions load only while the dialog is open.
 */
export function RevisionHistoryDialog({
  entityType,
  entityId,
  name,
}: {
  entityType: RevisionEntityType;
  entityId: string;
  name: string;
}) {
  const t = useTranslations('revisions');
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label={t('historyOf', { name })}
        >
          <History />
        </Button>
      </DialogTrigger>
      {/* React events bubble through the portal: keep clicks here from reaching a clickable row. */}
      <DialogContent className="sm:max-w-2xl" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>{t('historyOf', { name })}</DialogTitle>
          <DialogDescription>{t('historyDescription')}</DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh]">
          <RevisionHistory entityType={entityType} entityId={entityId} plain />
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
