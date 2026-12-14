import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { ApiKeyList } from '@/components/api-keys/api-key-list';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('nav'))('apiKeys') };
}

export default function Page() {
  return <ApiKeyList />;
}
