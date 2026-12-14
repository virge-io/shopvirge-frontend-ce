import 'server-only';

import type { ImageConfig } from '@shopvirge-ce/core';

const read = (name: string, fallback?: string): string => {
  const value = process.env[name]?.trim();
  if (value) return value;
  if (fallback !== undefined) return fallback;
  throw new Error(
    `Missing required environment variable ${name}. See apps/storefront/.env.example.`,
  );
};

/** Runtime configuration, read on the server. Nothing here is baked into the client bundle. */
export const env = {
  get apiUrl() {
    return read('SHOPVIRGE_API_URL', 'http://localhost:8080');
  },
  get shopId() {
    return read('SHOPVIRGE_SHOP_ID');
  },
  get siteUrl() {
    return read('SITE_URL', 'http://localhost:3001').replace(/\/+$/, '');
  },
  get theme() {
    return read('THEME', 'default');
  },
  get revalidateSeconds() {
    return Number(read('REVALIDATE_SECONDS', '300')) || 300;
  },
  get revalidateSecret() {
    return process.env.REVALIDATE_SECRET?.trim() || null;
  },
  /** Base URL the *server* uses to fetch images (OG images). Defaults to IMAGE_BASE_URL. */
  get imageInternalBaseUrl() {
    return process.env.IMAGE_INTERNAL_BASE_URL?.trim() || null;
  },
  get image(): ImageConfig {
    const mode = read('IMAGE_MODE', 'direct');
    const baseUrl = read('IMAGE_BASE_URL', 'http://localhost:8333/shopvirge-images');
    return mode === 'serverless-image-handler'
      ? { mode, baseUrl, bucket: read('IMAGE_BUCKET') }
      : { mode: 'direct', baseUrl };
  },
};
