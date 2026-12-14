/**
 * Typed facades over `@shopvirge/shopvirge-client`.
 *
 * - `createStorefrontApi` — public, unauthenticated calls used by the storefront.
 * - `createAdminApi`      — authenticated calls used by the back-office.
 *
 * Both hide operation ids, the shop id and DTO shapes. The generated client keeps its
 * settings in a module-level `OpenAPI` object; `configureClient` is idempotent and is
 * called by both factories. On the server only public calls are made (no token), so the
 * shared global is safe; tokens are only set in the browser (admin).
 */
import {
  ApiError,
  OpenAPI,
  createAttribute,
  createAttributeOption,
  createCategory,
  createOrdersPost,
  createPaymentIntentShopsShopIdStripePost,
  createProduct,
  createProductToTag,
  createTag,
  deleteAttribute,
  deleteAttributeOption,
  deleteCategory,
  deleteOrdersOrderIdDelete,
  deleteProduct,
  deleteProductToTag,
  deleteTag,
  getAvailableAttributesShopsShopIdCategoriesCategoryIdAvailableAttributesGet,
  getByIdOrdersIdGet,
  getByIdShopsShopIdGet,
  getCartProductsShopsShopIdPricesPost,
  getConfigShopsConfigShopIdGet,
  getOrderProductsInStockOrdersStockOrderIdGet,
  getProduct,
  getProductRevision,
  getProductsShopsShopIdPricesGet,
  getRevision,
  getSignedUploadUrlShopsShopIdImagesSignedUrlImageNameGet,
  getWithOptionsShopsShopIdAttributesWithOptionsGet,
  listCategories,
  listPublicCategories,
  listCompleteOrders,
  listKeysShopsShopIdApiKeysGet,
  listPendingOrders,
  listProductRevisions,
  listProductToTags,
  listProducts,
  listShopRevisions,
  listTags,
  listTrashShopsShopIdTrashGet,
  mintShopsShopIdApiKeysPost,
  patchOrdersOrderIdPatch,
  productAttributeValuesList,
  productAttributeValuesReplaceForProduct,
  quoteOrdersQuotePost,
  restoreAttribute,
  restoreAttributeRevision,
  restoreCategory,
  restoreCategoryRevision,
  restoreProduct,
  restoreProductRevision,
  restoreTag,
  restoreTagRevision,
  revokeShopsShopIdApiKeysKeyIdDelete,
  swapShopsShopIdCategoriesCategoryIdSwapPut,
  swapShopsShopIdProductsProductIdSwapPut,
  updateAttribute,
  updateCategory,
  updateConfigShopsConfigShopIdPut,
  updateProduct,
  updateTag,
  type ConfigurationV1_Input,
  type ConfigurationV1_Output,
  type ProductWithDefaultPrice,
} from '@shopvirge/shopvirge-client';

import type { CartLine } from './cart';
import {
  fromCategoryInput,
  fromProductInput,
  toApiKey,
  toAttribute,
  toCatalogCategory,
  toCatalogFacet,
  toCatalogProduct,
  toCategory,
  toMintedApiKey,
  toOrder,
  toOrderQuote,
  toProduct,
  toRestoreResult,
  toRevision,
  toRevisionWithData,
  toShopSettings,
  toTag,
  toTrashItem,
  toTranslationFields,
  toVatRates,
  type ProductResponseDto,
} from './mappers';
import { slugify } from './slug';
import type {
  ApiKey,
  Attribute,
  AttributeInput,
  CatalogCategory,
  CatalogFacet,
  CatalogProduct,
  Category,
  CategoryInput,
  LanguageSlot,
  MintedApiKey,
  Order,
  OrderQuote,
  OrderStatus,
  Product,
  ProductInput,
  RestoreResult,
  Revision,
  RevisionEntityType,
  RevisionWithData,
  ShopSettings,
  Tag,
  TagInput,
  TaxCategory,
  TrashItem,
  VatRates,
} from './types';

/* ------------------------------------------------------------------ configuration & errors */

export type TokenProvider = () => Promise<string | undefined> | string | undefined;

export interface ShopApiConfig {
  /** Backend base URL, e.g. `http://localhost:8080`. */
  baseUrl: string;
  /** The single shop this deployment serves. */
  shopId: string;
  /** Bearer token provider (Cognito access token). Admin only. */
  token?: TokenProvider;
}

export function configureClient({
  baseUrl,
  token,
}: Pick<ShopApiConfig, 'baseUrl' | 'token'>): void {
  OpenAPI.BASE = baseUrl.replace(/\/+$/, '');
  if (token) OpenAPI.TOKEN = async () => (await token()) ?? '';
}

/** Error raised by every facade method; carries the HTTP status and the backend's message. */
export class ShopApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ShopApiError';
  }
  get isNotFound() {
    return this.status === 404;
  }
  get isUnauthorized() {
    return this.status === 401 || this.status === 403;
  }
  get isConflict() {
    return this.status === 409;
  }
}

function detailMessage(body: unknown, fallback: string): string {
  if (body && typeof body === 'object' && 'detail' in body) {
    const detail = (body as { detail: unknown }).detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail))
      return detail
        .map((d) =>
          d && typeof d === 'object' && 'msg' in d
            ? String((d as { msg: unknown }).msg)
            : String(d),
        )
        .join('; ');
  }
  return fallback;
}

async function call<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof ApiError) {
      throw new ShopApiError(
        detailMessage(err.body, err.statusText || err.message),
        err.status,
        err.body,
      );
    }
    if (err instanceof Error) throw new ShopApiError(err.message, 0);
    throw new ShopApiError('Unknown error', 0, err);
  }
}

function idOf(created: unknown): string {
  if (created && typeof created === 'object' && 'id' in created)
    return String((created as { id: unknown }).id);
  throw new ShopApiError('Backend did not return an id for the created entity', 500, created);
}

/* ------------------------------------------------------------------ storefront */

export interface CreateOrderInput {
  lines: (CartLine & { productName: string })[];
  email: string;
  notes?: string;
}

export interface StorefrontApi {
  readonly shopId: string;
  settings(): Promise<ShopSettings>;
  categories(slot: LanguageSlot): Promise<CatalogCategory[]>;
  /** Full localized catalogue (the backend returns it in one call; filter with `queryCatalog`). */
  catalog(
    slot: LanguageSlot,
    options?: { forceUniqueProductNames?: boolean },
  ): Promise<CatalogProduct[]>;
  /**
   * Attribute facets available within a category, labelled in one language (optionally narrowed
   * by selected options). Also used to label a product's attribute values.
   */
  facets(
    categoryId: string,
    options?: { slot?: LanguageSlot; selectedOptionIds?: string[] },
  ): Promise<CatalogFacet[]>;
  /** Fresh product data for cart lines; falls back to main language per product. */
  cartProducts(slot: LanguageSlot, productIds: string[]): Promise<CatalogProduct[]>;
  quote(lines: CartLine[]): Promise<OrderQuote>;
  createOrder(input: CreateOrderInput): Promise<Order>;
  order(orderId: string): Promise<Order>;
  setOrderStatus(orderId: string, status: OrderStatus): Promise<void>;
  /** Product ids of the order that are (still) in stock. */
  inStock(orderId: string): Promise<boolean>;
  createPaymentIntent(orderId: string): Promise<{ clientSecret: string }>;
}

export function createStorefrontApi(config: ShopApiConfig): StorefrontApi {
  configureClient(config);
  const { shopId } = config;

  // Public route: the storefront never holds credentials. (`listCategories` is the guarded admin list.)
  const categoriesRaw = () => call(() => listPublicCategories({ shopId }));

  return {
    shopId,
    settings: async () =>
      toShopSettings(await call(() => getConfigShopsConfigShopIdGet({ shopId }))),

    categories: async (slot) =>
      (await categoriesRaw())
        .map((c) => toCatalogCategory(c, slot))
        .sort((a, b) => a.orderNumber - b.orderNumber || a.name.localeCompare(b.name)),

    catalog: async (slot, options = {}) => {
      const [products, categories] = await Promise.all([
        call(() => getProductsShopsShopIdPricesGet({ shopId, lang: slot })),
        categoriesRaw(),
      ]);
      const categoryIdByName = new Map(
        categories.map((c) => [toCatalogCategory(c, slot).name, c.id]),
      );
      return (products as ProductResponseDto[])
        .map((p) => toCatalogProduct(p, { categoryIdByName, ...options }))
        .filter(
          (p) => p.price !== null || p.recurringMonthly !== null || p.recurringYearly !== null,
        );
    },

    facets: async (categoryId, { slot = 'main', selectedOptionIds } = {}) => {
      const dto = await call(() =>
        getAvailableAttributesShopsShopIdCategoriesCategoryIdAvailableAttributesGet({
          shopId,
          categoryId,
          ...(selectedOptionIds?.length ? { optionId: selectedOptionIds } : {}),
        }),
      );
      return dto.map((a) => toCatalogFacet(a, slot)).filter((f) => f.options.length > 0);
    },

    cartProducts: async (slot, productIds) => {
      if (productIds.length === 0) return [];
      const dto = await call(() =>
        getCartProductsShopsShopIdPricesPost({
          shopId,
          lang: slot,
          requestBody: { products: productIds },
        }),
      );
      return (dto as ProductResponseDto[]).map((p) => toCatalogProduct(p));
    },

    quote: async (lines) =>
      toOrderQuote(
        await call(() =>
          quoteOrdersQuotePost({
            requestBody: {
              shop_id: shopId,
              order_info: lines.map((l) => ({
                product_id: l.productId,
                product_name: l.productId,
                quantity: l.quantity,
                plan: l.plan,
              })),
            },
          }),
        ),
      ),

    createOrder: async ({ lines, email, notes }) => {
      const created = await call(() =>
        createOrdersPost({
          requestBody: {
            shop_id: shopId,
            account_name: email,
            notes: notes ?? null,
            order_info: lines.map((l) => ({
              product_id: l.productId,
              product_name: l.productName,
              quantity: l.quantity,
              plan: l.plan,
            })),
          },
        }),
      );
      return toOrder({ ...created, shop_id: shopId });
    },

    order: async (orderId) => toOrder(await call(() => getByIdOrdersIdGet({ id: orderId }))),

    setOrderStatus: async (orderId, status) => {
      await call(() => patchOrdersOrderIdPatch({ orderId, requestBody: { status } }));
    },

    inStock: async (orderId) => {
      const result: unknown = await call(() =>
        getOrderProductsInStockOrdersStockOrderIdGet({ orderId }),
      );
      return result !== false;
    },

    createPaymentIntent: async (orderId) => {
      const res = await call(() => createPaymentIntentShopsShopIdStripePost({ shopId, orderId }));
      const clientSecret = res.clientSecret ?? res.client_secret;
      if (!clientSecret)
        throw new ShopApiError('Payment provider did not return a client secret', 502, res);
      return { clientSecret };
    },
  };
}

/* ------------------------------------------------------------------ back-office */

export interface ProductListParams {
  /** Free text: searches across columns. */
  q?: string;
  /** Exact product id, SKU or short id. */
  idOrSku?: string;
  taxCategory?: TaxCategory;
  categoryId?: string;
  priceMin?: number;
  priceMax?: number;
  /** ISO date (inclusive). */
  modifiedFrom?: string;
  /** ISO date (inclusive). */
  modifiedTo?: string;
}

export interface OrderListParams {
  status?: 'pending' | 'complete';
}

/** Shop configuration document as stored by the backend (versioned JSON). */
export type ShopConfiguration = ConfigurationV1_Output;
export interface ShopConfigurationDocument {
  config: ShopConfiguration;
  version: number;
  stripePublicKey: string | null;
}

export interface ShopInfo {
  id: string;
  name: string;
  description: string;
  url: string | null;
  vatRates: VatRates;
}

export interface UploadedImage {
  key: string;
}

export interface AdminApi {
  readonly shopId: string;
  shop(): Promise<ShopInfo>;
  config: {
    get(): Promise<ShopConfigurationDocument>;
    update(config: ShopConfiguration, version: number): Promise<ShopConfigurationDocument>;
  };
  products: {
    list(params?: ProductListParams): Promise<Product[]>;
    get(id: string): Promise<Product>;
    create(input: ProductInput): Promise<string>;
    update(id: string, input: ProductInput): Promise<void>;
    remove(id: string): Promise<void>;
    move(id: string, direction: 'up' | 'down'): Promise<void>;
    tagIds(id: string): Promise<string[]>;
    setTags(id: string, tagIds: string[]): Promise<void>;
    attributeOptionIds(id: string): Promise<string[]>;
    setAttributeOptions(id: string, optionIds: string[]): Promise<void>;
  };
  categories: {
    list(): Promise<Category[]>;
    create(input: CategoryInput): Promise<string>;
    update(id: string, input: CategoryInput): Promise<void>;
    remove(id: string, options?: { detachProducts?: boolean }): Promise<void>;
    move(id: string, direction: 'up' | 'down'): Promise<void>;
  };
  tags: {
    list(): Promise<Tag[]>;
    create(input: TagInput): Promise<string>;
    update(id: string, input: TagInput): Promise<void>;
    remove(id: string): Promise<void>;
  };
  attributes: {
    list(): Promise<Attribute[]>;
    create(input: AttributeInput): Promise<string>;
    update(id: string, input: AttributeInput): Promise<void>;
    remove(id: string): Promise<void>;
    addOption(attributeId: string, valueKey: string): Promise<void>;
    removeOption(optionId: string): Promise<void>;
  };
  orders: {
    list(params?: OrderListParams): Promise<Order[]>;
    get(id: string): Promise<Order>;
    setStatus(id: string, status: OrderStatus): Promise<void>;
    remove(id: string): Promise<void>;
  };
  revisions: {
    feed(params?: { entityType?: RevisionEntityType; limit?: number }): Promise<Revision[]>;
    forEntity(entityType: RevisionEntityType, entityId: string): Promise<Revision[]>;
    get(
      revision: Pick<Revision, 'id' | 'entityType' | 'entityId' | 'revisionNo'>,
    ): Promise<RevisionWithData>;
    restore(
      entityType: RevisionEntityType,
      entityId: string,
      revisionNo: number,
    ): Promise<RestoreResult>;
    trash(): Promise<TrashItem[]>;
    restoreDeleted(entityType: RevisionEntityType, entityId: string): Promise<RestoreResult>;
  };
  apiKeys: {
    list(): Promise<ApiKey[]>;
    mint(name: string): Promise<MintedApiKey>;
    revoke(id: string): Promise<void>;
  };
  images: {
    /**
     * Uploads a file through a presigned S3 POST and returns the stored key. `onProgress` gets
     * the uploaded fraction (0–1) while the file is sent.
     */
    upload(
      file: File,
      name?: string,
      onProgress?: (fraction: number) => void,
    ): Promise<UploadedImage>;
  };
}

function productFilters(p: ProductListParams): string[] {
  const filters: string[] = [];
  if (p.q?.trim()) filters.push(p.q.trim());
  if (p.taxCategory) filters.push(`tax_category:${p.taxCategory}`);
  if (p.categoryId) filters.push(`category_id:${p.categoryId}`);
  return filters;
}

function matchesClientFilters(product: Product, p: ProductListParams): boolean {
  if (p.idOrSku) {
    const needle = p.idOrSku.trim().toLowerCase();
    if (![product.id, product.sku, product.shortId].some((v) => v?.toLowerCase() === needle))
      return false;
  }
  if (p.priceMin !== undefined && (product.priceExVat ?? -Infinity) < p.priceMin) return false;
  if (p.priceMax !== undefined && (product.priceExVat ?? Infinity) > p.priceMax) return false;
  const day = product.modifiedAt?.slice(0, 10) ?? null;
  if (p.modifiedFrom && (!day || day < p.modifiedFrom)) return false;
  if (p.modifiedTo && (!day || day > p.modifiedTo)) return false;
  return true;
}

export function createAdminApi(config: ShopApiConfig): AdminApi {
  configureClient(config);
  const { shopId } = config;

  const restoreRevisionFns = {
    product: (id: string, revisionNo: number) =>
      restoreProductRevision({ shopId, productId: id, revisionNo }),
    category: (id: string, revisionNo: number) =>
      restoreCategoryRevision({ shopId, categoryId: id, revisionNo }),
    tag: (id: string, revisionNo: number) => restoreTagRevision({ shopId, tagId: id, revisionNo }),
    attribute: (id: string, revisionNo: number) =>
      restoreAttributeRevision({ shopId, attributeId: id, revisionNo }),
  } as const;

  const restoreDeletedFns = {
    product: (id: string) => restoreProduct({ shopId, productId: id }),
    category: (id: string) => restoreCategory({ shopId, categoryId: id }),
    tag: (id: string) => restoreTag({ shopId, tagId: id }),
    attribute: (id: string) => restoreAttribute({ shopId, attributeId: id }),
  } as const;

  const tagLinks = (productId: string) =>
    call(() => listProductToTags({ shopId, filter: [`product_id:${productId}`], limit: 0 })).then(
      (links) => links.filter((l) => l.product_id === productId),
    );

  return {
    shopId,

    shop: async () => {
      const dto = await call(() => getByIdShopsShopIdGet({ shopId }));
      return {
        id: dto.id,
        name: dto.name,
        description: dto.description,
        url: dto.external_url ?? dto.internal_url ?? null,
        vatRates: toVatRates(dto),
      };
    },

    config: {
      get: async () => {
        const dto = await call(() => getConfigShopsConfigShopIdGet({ shopId }));
        return {
          config: dto.config,
          version: dto.config_version,
          stripePublicKey: dto.stripe_public_key,
        };
      },
      update: async (cfg, version) => {
        const dto = await call(() =>
          updateConfigShopsConfigShopIdPut({
            shopId,
            requestBody: { config: cfg as ConfigurationV1_Input, config_version: version },
          }),
        );
        return { config: dto.config, version: dto.config_version, stripePublicKey: null };
      },
    },

    products: {
      list: async (params = {}) => {
        const filters = productFilters(params);
        const dto = await call(() =>
          listProducts({
            shopId,
            limit: 0,
            sort: ['order_number:ASC'],
            ...(filters.length ? { filter: filters } : {}),
          }),
        );
        return dto.map(toProduct).filter((p) => matchesClientFilters(p, params));
      },
      get: async (id) => {
        const dto = await call(() => getProduct({ shopId, productId: id }));
        return toProduct({ ...dto, prices: null } as ProductWithDefaultPrice);
      },
      create: async (input) =>
        idOf(
          await call(() => createProduct({ shopId, requestBody: fromProductInput(shopId, input) })),
        ),
      update: async (id, input) => {
        await call(() =>
          updateProduct({ shopId, productId: id, requestBody: fromProductInput(shopId, input) }),
        );
      },
      remove: async (id) => {
        await call(() => deleteProduct({ shopId, productId: id }));
      },
      move: async (id, direction) => {
        await call(() =>
          swapShopsShopIdProductsProductIdSwapPut({
            shopId,
            productId: id,
            moveUp: direction === 'up',
          }),
        );
      },
      tagIds: async (id) => (await tagLinks(id)).map((l) => l.tag_id),
      setTags: async (id, tagIds) => {
        const links = await tagLinks(id);
        const wanted = new Set(tagIds);
        const existing = new Set(links.map((l) => l.tag_id));
        await Promise.all([
          ...links
            .filter((l) => !wanted.has(l.tag_id))
            .map((l) => call(() => deleteProductToTag({ shopId, productToTagId: l.id }))),
          ...tagIds
            .filter((t) => !existing.has(t))
            .map((tagId) =>
              call(() =>
                createProductToTag({
                  shopId,
                  requestBody: { shop_id: shopId, product_id: id, tag_id: tagId },
                }),
              ),
            ),
        ]);
      },
      attributeOptionIds: async (id) => {
        const values = await call(() =>
          productAttributeValuesList({ shopId, filter: [`product_id:${id}`], limit: 0 }),
        );
        return values
          .filter((v) => v.product_id === id && v.option_id)
          .map((v) => v.option_id as string);
      },
      setAttributeOptions: async (id, optionIds) => {
        await call(() =>
          productAttributeValuesReplaceForProduct({
            shopId,
            productId: id,
            requestBody: { option_ids: optionIds },
          }),
        );
      },
    },

    categories: {
      list: async () =>
        (await call(() => listCategories({ shopId, limit: 0 })))
          .map(toCategory)
          .sort((a, b) => a.orderNumber - b.orderNumber),
      create: async (input) =>
        idOf(
          await call(() =>
            createCategory({ shopId, requestBody: fromCategoryInput(shopId, input) }),
          ),
        ),
      update: async (id, input) => {
        await call(() =>
          updateCategory({ shopId, categoryId: id, requestBody: fromCategoryInput(shopId, input) }),
        );
      },
      remove: async (id, options = {}) => {
        await call(() =>
          deleteCategory({
            shopId,
            categoryId: id,
            ...(options.detachProducts ? { detach: true } : {}),
          }),
        );
      },
      move: async (id, direction) => {
        await call(() =>
          swapShopsShopIdCategoriesCategoryIdSwapPut({
            shopId,
            categoryId: id,
            moveUp: direction === 'up',
          }),
        );
      },
    },

    tags: {
      list: async () => (await call(() => listTags({ shopId, limit: 0 }))).map(toTag),
      create: async (input) =>
        idOf(
          await call(() =>
            createTag({
              shopId,
              requestBody: {
                shop_id: shopId,
                name: input.key || slugify(input.name.main),
                translation: toTranslationFields('name', input.name) as { main_name: string },
              },
            }),
          ),
        ),
      update: async (id, input) => {
        await call(() =>
          updateTag({
            shopId,
            tagId: id,
            requestBody: {
              shop_id: shopId,
              name: input.key || slugify(input.name.main),
              translation: toTranslationFields('name', input.name) as { main_name: string },
            },
          }),
        );
      },
      remove: async (id) => {
        await call(() => deleteTag({ shopId, tagId: id }));
      },
    },

    attributes: {
      list: async () =>
        (
          await call(() => getWithOptionsShopsShopIdAttributesWithOptionsGet({ shopId, limit: 0 }))
        ).map(toAttribute),
      create: async (input) =>
        (
          await call(() =>
            createAttribute({
              shopId,
              requestBody: {
                name: input.key,
                unit: input.unit,
                translation: toTranslationFields('name', input.name) as { main_name: string },
              },
            }),
          )
        ).id,
      update: async (id, input) => {
        await call(() =>
          updateAttribute({
            shopId,
            attributeId: id,
            requestBody: {
              name: input.key,
              unit: input.unit,
              translation: toTranslationFields('name', input.name) as { main_name: string },
            },
          }),
        );
      },
      remove: async (id) => {
        await call(() => deleteAttribute({ shopId, attributeId: id }));
      },
      addOption: async (attributeId, valueKey) => {
        await call(() =>
          createAttributeOption({
            shopId,
            requestBody: { attribute_id: attributeId, value_key: valueKey },
          }),
        );
      },
      removeOption: async (optionId) => {
        await call(() => deleteAttributeOption({ shopId, optionId }));
      },
    },

    orders: {
      list: async (params = {}) => {
        const fetchers = {
          pending: () =>
            call(() => listPendingOrders({ shopId, limit: 0, sort: ['created_at:DESC'] })),
          complete: () =>
            call(() => listCompleteOrders({ shopId, limit: 0, sort: ['created_at:DESC'] })),
        };
        const lists = params.status
          ? [await fetchers[params.status]()]
          : await Promise.all([fetchers.pending(), fetchers.complete()]);
        return lists
          .flat()
          .map(toOrder)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      },
      get: async (id) => toOrder(await call(() => getByIdOrdersIdGet({ id }))),
      setStatus: async (id, status) => {
        await call(() => patchOrdersOrderIdPatch({ orderId: id, requestBody: { status } }));
      },
      remove: async (id) => {
        await call(() => deleteOrdersOrderIdDelete({ orderId: id }));
      },
    },

    revisions: {
      feed: async (params = {}) =>
        (
          await call(() =>
            listShopRevisions({
              shopId,
              limit: params.limit ?? 50,
              ...(params.entityType ? { entityType: params.entityType } : {}),
            }),
          )
        ).map(toRevision),
      forEntity: async (entityType, entityId) =>
        entityType === 'product'
          ? (await call(() => listProductRevisions({ shopId, productId: entityId }))).map(
              toRevision,
            )
          : (await call(() => listShopRevisions({ shopId, entityType, entityId, limit: 100 }))).map(
              toRevision,
            ),
      get: async (rev) =>
        rev.entityType === 'product'
          ? toRevisionWithData(
              await call(() =>
                getProductRevision({ shopId, productId: rev.entityId, revisionNo: rev.revisionNo }),
              ),
            )
          : toRevisionWithData(await call(() => getRevision({ shopId, revisionId: rev.id }))),
      restore: async (entityType, entityId, revisionNo) =>
        toRestoreResult(await call(() => restoreRevisionFns[entityType](entityId, revisionNo))),
      trash: async () =>
        (await call(() => listTrashShopsShopIdTrashGet({ shopId }))).map(toTrashItem),
      restoreDeleted: async (entityType, entityId) =>
        toRestoreResult(await call(() => restoreDeletedFns[entityType](entityId))),
    },

    apiKeys: {
      list: async () => (await call(() => listKeysShopsShopIdApiKeysGet({ shopId }))).map(toApiKey),
      mint: async (name) =>
        toMintedApiKey(
          await call(() => mintShopsShopIdApiKeysPost({ shopId, requestBody: { name } })),
        ),
      revoke: async (id) => {
        await call(() => revokeShopsShopIdApiKeysKeyIdDelete({ shopId, keyId: id }));
      },
    },

    images: {
      upload: async (file, name, onProgress) => {
        const ext = file.name.includes('.') ? file.name.split('.').pop() : 'jpg';
        const base = slugify(name ?? file.name.replace(/\.[^.]+$/, '')) || 'image';
        const imageName = `${base}-${Date.now().toString(36)}.${ext}`;
        const signed = (await call(() =>
          getSignedUploadUrlShopsShopIdImagesSignedUrlImageNameGet({ shopId, imageName }),
        )) as { url?: string; fields?: Record<string, string> } | null;
        if (!signed?.url || !signed.fields)
          throw new ShopApiError('Image storage is not configured', 503, signed);
        const form = new FormData();
        for (const [k, v] of Object.entries(signed.fields)) form.append(k, v);
        form.append('file', file);
        const status = await postForm(signed.url, form, onProgress);
        if (status < 200 || status >= 300)
          throw new ShopApiError(`Image upload failed (${status})`, status);
        return { key: signed.fields.key ?? `${shopId}/${imageName}` };
      },
    },
  };
}

/**
 * POSTs a form and resolves with the HTTP status. Uses XMLHttpRequest when progress is wanted,
 * because fetch cannot report upload progress.
 */
function postForm(
  url: string,
  body: FormData,
  onProgress?: (fraction: number) => void,
): Promise<number> {
  if (!onProgress || typeof XMLHttpRequest === 'undefined')
    return fetch(url, { method: 'POST', body }).then((r) => r.status);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => resolve(xhr.status);
    xhr.onerror = () => reject(new ShopApiError('Image upload failed (network error)', 0));
    xhr.send(body);
  });
}
