import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { TagList } from '@/components/tags/tag-list';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('nav'))('tags') };
}

export default function Page() {
  return <TagList />;
}
