'use client';

import { Button } from '@shopvirge-ce/ui/components/button';
import { TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { EmptyState } from '@/components/empty-state';

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('common');
  return (
    <EmptyState
      icon={TriangleAlert}
      title={t('errorTitle')}
      description={t('errorDescription')}
      action={<Button onClick={reset}>{t('retry')}</Button>}
    />
  );
}
