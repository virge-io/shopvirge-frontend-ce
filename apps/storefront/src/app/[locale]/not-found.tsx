import { Button } from '@shopvirge-ce/ui/components/button';
import { SearchX } from 'lucide-react';
import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';

import { EmptyState } from '@/components/empty-state';
import { routes } from '@/lib/routes';

export default async function NotFound() {
  const [t, tn, locale] = await Promise.all([
    getTranslations('common'),
    getTranslations('home'),
    getLocale(),
  ]);
  return (
    <EmptyState
      icon={SearchX}
      title={t('notFoundTitle')}
      description={t('notFoundDescription')}
      action={
        <Button asChild>
          <Link href={routes.products(locale)}>{tn('viewAll')}</Link>
        </Button>
      }
    />
  );
}
