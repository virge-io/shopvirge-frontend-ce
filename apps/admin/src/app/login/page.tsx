import { Alert, AlertDescription, AlertTitle } from '@shopvirge-ce/ui/components/alert';
import { Button } from '@shopvirge-ce/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@shopvirge-ce/ui/components/card';
import { LogIn, TriangleAlert } from 'lucide-react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { auth, signIn } from '@/auth';
import { env } from '@/lib/env';
import { safeCallbackUrl } from '@/lib/safe-redirect';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth');
  return { title: t('signInTitle') };
}

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const params = await searchParams;
  const callbackUrl = safeCallbackUrl(params.callbackUrl);
  const t = await getTranslations('auth');
  const session = await auth();
  // `expired` means the backend rejected the current token (401). Sending a signed-in user straight
  // back would loop forever, so they sign in again explicitly to get fresh tokens.
  if (session && !session.error && !params.error && !params.expired) redirect(callbackUrl);

  async function login() {
    'use server';
    await signIn('cognito', { redirectTo: callbackUrl });
  }

  const configured = env.authConfigured;
  return (
    <main className="bg-muted/40 flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">{t('signInTitle')}</CardTitle>
          <CardDescription>{t('signInDescription')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {params.expired ? (
            <Alert>
              <TriangleAlert />
              <AlertTitle>{t('sessionExpired')}</AlertTitle>
            </Alert>
          ) : null}
          {params.error ? (
            <Alert variant="destructive">
              <TriangleAlert />
              <AlertTitle>{t('signInFailed')}</AlertTitle>
              <AlertDescription>{t('signInFailedDescription')}</AlertDescription>
            </Alert>
          ) : null}
          {!configured ? (
            <Alert>
              <TriangleAlert />
              <AlertTitle>{t('notConfiguredTitle')}</AlertTitle>
              <AlertDescription>
                <p>{t('notConfiguredDescription')}</p>
                <code className="bg-muted mt-2 block rounded px-2 py-1 text-xs">
                  AUTH_SECRET · AUTH_COGNITO_ISSUER · AUTH_COGNITO_ID
                </code>
              </AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
        <CardFooter>
          <form action={login} className="w-full">
            <Button type="submit" className="w-full" size="lg" disabled={!configured}>
              <LogIn /> {t('signIn')}
            </Button>
          </form>
        </CardFooter>
      </Card>
    </main>
  );
}
