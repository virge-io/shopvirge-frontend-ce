import 'server-only';

import type { ImageConfig } from '@shopvirge-ce/core';

const read = (name: string, fallback?: string): string => {
  const value = process.env[name]?.trim();
  if (value) return value;
  if (fallback !== undefined) return fallback;
  throw new Error(`Missing required environment variable ${name}. See apps/admin/.env.example.`);
};

const optional = (name: string) => process.env[name]?.trim() || null;

/** Runtime configuration, read on the server. Nothing here is baked into the client bundle. */
export const env = {
  get apiUrl() {
    return read('SHOPVIRGE_API_URL', 'http://localhost:8080').replace(/\/+$/, '');
  },
  get shopId() {
    return read('SHOPVIRGE_SHOP_ID');
  },
  get storefrontUrl() {
    return read('STOREFRONT_URL', 'http://localhost:3001').replace(/\/+$/, '');
  },
  /** Storefront URL reachable from this server (for revalidation); defaults to STOREFRONT_URL. */
  get storefrontInternalUrl() {
    return (optional('STOREFRONT_INTERNAL_URL') ?? this.storefrontUrl).replace(/\/+$/, '');
  },
  get revalidateSecret() {
    return optional('REVALIDATE_SECRET');
  },
  /** True when a Cognito app client is configured; the login page explains the setup otherwise. */
  get authConfigured() {
    return Boolean(
      optional('AUTH_COGNITO_ISSUER') && optional('AUTH_COGNITO_ID') && optional('AUTH_SECRET'),
    );
  },
  get image(): ImageConfig {
    const mode = read('IMAGE_MODE', 'direct');
    const baseUrl = read('IMAGE_BASE_URL', 'http://localhost:8333/shopvirge-images');
    return mode === 'serverless-image-handler'
      ? { mode, baseUrl, bucket: read('IMAGE_BUCKET') }
      : { mode: 'direct', baseUrl };
  },
};
