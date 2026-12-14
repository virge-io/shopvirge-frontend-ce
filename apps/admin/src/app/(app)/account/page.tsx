import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AccountView } from '@/components/account/account-view';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('nav'))('account') };
}

export default function Page() {
  return <AccountView />;
}
