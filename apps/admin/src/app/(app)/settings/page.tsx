import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { SettingsEditor } from '@/components/settings/settings-editor';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('nav'))('settings') };
}

export default function SettingsPage() {
  return <SettingsEditor />;
}
