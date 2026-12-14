import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AttributeList } from '@/components/attributes/attribute-list';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('nav'))('attributes') };
}

export default function Page() {
  return <AttributeList />;
}
