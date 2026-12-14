import type { MetadataRoute } from 'next';

import { getSettings, imageUrl } from '@/lib/shop';

export const dynamic = 'force-dynamic';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  try {
    const settings = await getSettings();
    return {
      name: settings.name,
      short_name: settings.name,
      start_url: '/',
      display: 'standalone',
      background_color: '#ffffff',
      theme_color: '#ffffff',
      icons: settings.logo
        ? [
            {
              src: imageUrl(settings.logo, { width: 512, height: 512 }),
              sizes: '512x512',
              type: 'image/png',
            },
          ]
        : [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
    };
  } catch {
    return { name: 'Shop', start_url: '/', display: 'standalone' };
  }
}
