'use client';

import { Alert, AlertDescription, AlertTitle } from '@shopvirge-ce/ui/components/alert';
import { Button } from '@shopvirge-ce/ui/components/button';
import { Skeleton } from '@shopvirge-ce/ui/components/skeleton';
import { CircleAlert, Inbox } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

/** Error state with a retry button (BF-25). */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const t = useTranslations('common');
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{t('errorTitle')}</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center gap-3">
        <span>{error instanceof Error ? error.message : t('errorDescription')}</span>
        {onRetry ? (
          <Button size="sm" variant="outline" onClick={onRetry}>
            {t('retry')}
          </Button>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}

/** Loading state (BF-24). */
export function LoadingRows({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-10 text-center">
      <Inbox className="text-muted-foreground size-8" />
      <p className="font-medium">{title}</p>
      {description ? <p className="text-muted-foreground max-w-md text-sm">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
