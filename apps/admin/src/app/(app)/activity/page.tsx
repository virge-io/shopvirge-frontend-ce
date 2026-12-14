import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { ActivityView } from '@/components/activity/activity-view';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('nav'))('activity') };
}

export default function Page() {
  return <ActivityView />;
}
