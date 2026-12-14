'use client';

import {
  toShopLanguages,
  type OrderListParams,
  type ProductListParams,
  type Revision,
  type RevisionEntityType,
  type ShopLanguage,
} from '@shopvirge-ce/core';
import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { useAdmin } from '@/lib/admin-context';

/** Query keys in one place, so mutations can invalidate precisely. */
export const qk = {
  shop: ['shop'] as const,
  config: ['config'] as const,
  products: (params: ProductListParams = {}) => ['products', params] as const,
  allProducts: ['products'] as const,
  product: (id: string) => ['product', id] as const,
  productTags: (id: string) => ['product', id, 'tags'] as const,
  productOptions: (id: string) => ['product', id, 'options'] as const,
  categories: ['categories'] as const,
  tags: ['tags'] as const,
  attributes: ['attributes'] as const,
  orders: (params: OrderListParams = {}) => ['orders', params] as const,
  allOrders: ['orders'] as const,
  order: (id: string) => ['order', id] as const,
  revisions: (entityType?: RevisionEntityType) => ['revisions', entityType ?? 'all'] as const,
  allRevisions: ['revisions'] as const,
  entityRevisions: (entityType: RevisionEntityType, id: string) =>
    ['revisions', entityType, id] as const,
  revision: (r: Pick<Revision, 'id'>) => ['revision', r.id] as const,
  trash: ['trash'] as const,
  apiKeys: ['apiKeys'] as const,
};

export function useShop() {
  const { api } = useAdmin();
  return useQuery({ queryKey: qk.shop, queryFn: () => api.shop(), staleTime: 5 * 60_000 });
}

export function useShopConfig() {
  const { api } = useAdmin();
  return useQuery({ queryKey: qk.config, queryFn: () => api.config.get() });
}

/** Content languages of the shop (main + enabled alt slots). */
export function useShopLanguages(): ShopLanguage[] {
  const { data } = useShopConfig();
  return data ? toShopLanguages(data.config) : [{ slot: 'main', locale: 'en', name: 'English' }];
}

export function useProducts(params: ProductListParams = {}) {
  const { api } = useAdmin();
  return useQuery({
    queryKey: qk.products(params),
    queryFn: () => api.products.list(params),
    placeholderData: (prev) => prev,
  });
}

export function useProduct(id: string | null) {
  const { api } = useAdmin();
  return useQuery({
    queryKey: qk.product(id ?? 'new'),
    enabled: Boolean(id),
    queryFn: async () => {
      const productId = id as string;
      const [product, tagIds, attributeOptionIds] = await Promise.all([
        api.products.get(productId),
        api.products.tagIds(productId),
        api.products.attributeOptionIds(productId),
      ]);
      return { product, tagIds, attributeOptionIds };
    },
  });
}

export function useCategories() {
  const { api } = useAdmin();
  return useQuery({ queryKey: qk.categories, queryFn: () => api.categories.list() });
}

export function useTags() {
  const { api } = useAdmin();
  return useQuery({ queryKey: qk.tags, queryFn: () => api.tags.list() });
}

export function useAttributes() {
  const { api } = useAdmin();
  return useQuery({ queryKey: qk.attributes, queryFn: () => api.attributes.list() });
}

export function useOrders(params: OrderListParams = {}) {
  const { api } = useAdmin();
  return useQuery({
    queryKey: qk.orders(params),
    queryFn: () => api.orders.list(params),
    placeholderData: (prev) => prev,
  });
}

export function useOrder(id: string) {
  const { api } = useAdmin();
  return useQuery({ queryKey: qk.order(id), queryFn: () => api.orders.get(id) });
}

export function useRevisionFeed(entityType?: RevisionEntityType) {
  const { api } = useAdmin();
  return useQuery({
    queryKey: qk.revisions(entityType),
    queryFn: () => api.revisions.feed({ limit: 100, ...(entityType ? { entityType } : {}) }),
  });
}

export function useEntityRevisions(entityType: RevisionEntityType, id: string | null) {
  const { api } = useAdmin();
  return useQuery({
    queryKey: qk.entityRevisions(entityType, id ?? ''),
    enabled: Boolean(id),
    queryFn: () => api.revisions.forEntity(entityType, id as string),
  });
}

export function useTrash() {
  const { api } = useAdmin();
  return useQuery({ queryKey: qk.trash, queryFn: () => api.revisions.trash() });
}

export function useApiKeys() {
  const { api } = useAdmin();
  return useQuery({ queryKey: qk.apiKeys, queryFn: () => api.apiKeys.list() });
}

/**
 * A mutation that shows a success or error toast and invalidates the given queries afterwards.
 * Every write in the back-office goes through this, so feedback is consistent (BF-24/BF-25).
 */
export function useAdminMutation<TVars, TResult = unknown>(options: {
  mutationFn: (vars: TVars) => Promise<TResult>;
  invalidate?: QueryKey[];
  success?: string | false;
  onSuccess?: (result: TResult, vars: TVars) => void;
}) {
  const queryClient = useQueryClient();
  const t = useTranslations('feedback');
  return useMutation({
    mutationFn: options.mutationFn,
    onSuccess: async (result, vars) => {
      await Promise.all(
        (options.invalidate ?? []).map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      );
      if (options.success !== false) toast.success(options.success ?? t('saved'));
      options.onSuccess?.(result, vars);
    },
    onError: (error) => {
      toast.error(t('error'), { description: error instanceof Error ? error.message : undefined });
    },
  });
}
