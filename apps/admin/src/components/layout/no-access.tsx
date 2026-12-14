import { Button } from '@shopvirge-ce/ui/components/button';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@shopvirge-ce/ui/components/card';
import { getTranslations } from 'next-intl/server';

import { signOutAction } from '@/lib/actions';

/** Signed in, but not a member of this shop's Cognito group (nor an admin). */
export async function NoAccess({ shopId }: { shopId: string }) {
  const t = await getTranslations('auth');
  return (
    <main className="bg-muted/40 flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">{t('noAccessTitle')}</CardTitle>
          <CardDescription>{t('noAccessDescription')}</CardDescription>
          <code className="bg-muted mt-2 block rounded px-2 py-1 text-xs break-all">{shopId}</code>
        </CardHeader>
        <CardFooter>
          <form action={signOutAction} className="w-full">
            <Button type="submit" variant="outline" className="w-full">
              {t('signOut')}
            </Button>
          </form>
        </CardFooter>
      </Card>
    </main>
  );
}
