import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  transpilePackages: ['@shopvirge-ce/core', '@shopvirge-ce/ui', '@shopvirge-ce/i18n'],
  // Images are served by the image host or CDN (resolved by IMAGE_MODE); the browser loads them directly,
  // so Next's /_next/image optimizer is switched off rather than allowed to fetch arbitrary hosts.
  images: { unoptimized: true },
  poweredByHeader: false,
};

export default withNextIntl(nextConfig);
