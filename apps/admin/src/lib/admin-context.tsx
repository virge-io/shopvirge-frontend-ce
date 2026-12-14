'use client';

import {
  createAdminApi,
  createImageUrlResolver,
  type AdminApi,
  type ImageConfig,
  type ImageUrlResolver,
} from '@shopvirge-ce/core';
import { createContext, use, useMemo, type ReactNode } from 'react';

export interface AdminRuntimeConfig {
  shopId: string;
  storefrontUrl: string;
  image: ImageConfig;
  user: { name: string | null; email: string | null; isAdmin: boolean };
}

interface AdminContextValue extends AdminRuntimeConfig {
  api: AdminApi;
  imageUrl: ImageUrlResolver;
}

const AdminContext = createContext<AdminContextValue | null>(null);

/**
 * Runtime configuration from the server plus the typed API facade. The facade talks to the
 * same-origin proxy (/api/backend), which adds the user's token server-side.
 */
export function AdminProvider({
  config,
  children,
}: {
  config: AdminRuntimeConfig;
  children: ReactNode;
}) {
  const value = useMemo<AdminContextValue>(() => {
    const baseUrl =
      typeof window === 'undefined'
        ? 'http://localhost/api/backend'
        : `${window.location.origin}/api/backend`;
    return {
      ...config,
      api: createAdminApi({ baseUrl, shopId: config.shopId }),
      imageUrl: createImageUrlResolver(config.image),
    };
  }, [config]);
  return <AdminContext value={value}>{children}</AdminContext>;
}

export function useAdmin(): AdminContextValue {
  const ctx = use(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside <AdminProvider>');
  return ctx;
}
