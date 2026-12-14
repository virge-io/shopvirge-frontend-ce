'use client';

import { UI_LOCALES, type UiLocale } from '@shopvirge-ce/i18n';
import { Button } from '@shopvirge-ce/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@shopvirge-ce/ui/components/card';
import { Label } from '@shopvirge-ce/ui/components/label';
import { RadioGroup, RadioGroupItem } from '@shopvirge-ce/ui/components/radio-group';
import { LogOut } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useTransition } from 'react';

import { PageBody, PageHeader } from '@/components/common/page';
import { signOutAction, setUiLocaleAction } from '@/lib/actions';
import { useAdmin } from '@/lib/admin-context';

/** Account (BF-12, BF-13): who is signed in, interface language and theme, sign out. */
export function AccountView() {
  const t = useTranslations('account');
  const { user, shopId } = useAdmin();
  const locale = useLocale();
  const { theme, setTheme } = useTheme();
  const [pending, startTransition] = useTransition();
  return (
    <>
      <PageHeader title={t('title')} />
      <PageBody className="max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>{t('profile')}</CardTitle>
            <CardDescription>{t('profileDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
              <dt className="text-muted-foreground">{t('name')}</dt>
              <dd>{user.name ?? '—'}</dd>
              <dt className="text-muted-foreground">{t('email')}</dt>
              <dd>{user.email ?? '—'}</dd>
              <dt className="text-muted-foreground">{t('role')}</dt>
              <dd>{user.isAdmin ? t('roleAdmin') : t('roleShop')}</dd>
              <dt className="text-muted-foreground">{t('shop')}</dt>
              <dd className="font-mono text-xs break-all">{shopId}</dd>
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('preferences')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">{t('language')}</legend>
              <RadioGroup
                value={locale}
                onValueChange={(v) => startTransition(() => setUiLocaleAction(v as UiLocale))}
                disabled={pending}
                className="flex gap-6"
              >
                {UI_LOCALES.map((l) => (
                  <div key={l} className="flex items-center gap-2">
                    <RadioGroupItem value={l} id={`locale-${l}`} />
                    <Label htmlFor={`locale-${l}`}>{t(`locale.${l}`)}</Label>
                  </div>
                ))}
              </RadioGroup>
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">{t('theme')}</legend>
              <RadioGroup value={theme ?? 'system'} onValueChange={setTheme} className="flex gap-6">
                {(['light', 'dark', 'system'] as const).map((m) => (
                  <div key={m} className="flex items-center gap-2">
                    <RadioGroupItem value={m} id={`theme-${m}`} />
                    <Label htmlFor={`theme-${m}`}>{t(`themes.${m}`)}</Label>
                  </div>
                ))}
              </RadioGroup>
            </fieldset>
          </CardContent>
        </Card>
        <form action={signOutAction}>
          <Button type="submit" variant="outline">
            <LogOut /> {t('signOut')}
          </Button>
        </form>
      </PageBody>
    </>
  );
}
