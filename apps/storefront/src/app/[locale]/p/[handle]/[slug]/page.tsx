import { productAttributes, type CatalogProduct } from '@shopvirge-ce/core';
import { Badge } from '@shopvirge-ce/ui/components/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@shopvirge-ce/ui/components/breadcrumb';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { JsonLd } from '@/components/json-ld';
import { Markdown } from '@/components/markdown';
import { Price } from '@/components/price';
import { AddToCart } from '@/components/product/add-to-cart';
import { Gallery } from '@/components/product/gallery';
import { ProductCard, ProductGrid } from '@/components/product/product-card';
import { ShareButtons } from '@/components/product/share-buttons';
import { routes } from '@/lib/routes';
import { absoluteUrl, alternates, pageMetadata } from '@/lib/seo';
import {
  findProduct,
  getCatalog,
  getCategories,
  getFacets,
  getLocaleContext,
  getSettings,
  imageUrl,
} from '@/lib/shop';

type Params = PageProps<'/[locale]/p/[handle]/[slug]'>;

const LOW_STOCK = 5;

/** Product pages are generated on first request and then cached (ISR, revalidated by tag). */
export async function generateStaticParams() {
  return [];
}

async function productPaths(id: string) {
  const { languages } = await getSettings();
  const entries = await Promise.all(
    languages.map(async (l) => {
      const p = (await getCatalog(l.slot)).find((x) => x.id === id);
      return [l.locale, p ? routes.product(l.locale, p) : null] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<string, string | null>;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, handle } = await params;
  const { settings, slot } = await getLocaleContext(locale);
  const product = await findProduct(slot, handle);
  if (!product) return {};
  const paths = await productPaths(product.id);
  return pageMetadata({
    settings,
    locale,
    title: product.name,
    description: product.descriptionShort || product.description,
    path: routes.product(locale, product),
    alternates: alternates(settings.languages, locale, (l) => paths[l] ?? null),
    images: [absoluteUrl(`${routes.product(locale, product)}/opengraph-image`)],
  });
}

function availability(p: CatalogProduct, stockEnabled: boolean) {
  if (!stockEnabled || p.stock === null) return 'https://schema.org/InStock';
  return p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';
}

export default async function ProductPage({ params }: Params) {
  const { locale, handle, slug } = await params;
  setRequestLocale(locale);
  const { settings, slot } = await getLocaleContext(locale);
  const product = await findProduct(slot, handle);
  if (!product) notFound();
  if (slug !== product.slug || decodeURIComponent(handle) !== product.handle)
    permanentRedirect(routes.product(locale, product));

  const [t, tn, catalog, categories, facets] = await Promise.all([
    getTranslations('product'),
    getTranslations('nav'),
    getCatalog(slot),
    getCategories(slot),
    // Attribute labels come from the category's facets; without them the section is left out.
    product.categoryId && product.attributeOptionIds.length
      ? getFacets(product.categoryId, slot).catch(() => [])
      : [],
  ]);
  const attributes = productAttributes(product, facets);
  const category = categories.find((c) => c.id === product.categoryId);
  const related = catalog
    .filter((p) => p.id !== product.id && p.categoryId === product.categoryId)
    .slice(0, 4);
  const stockEnabled = settings.toggles.stockEnabled;
  const url = absoluteUrl(routes.product(locale, product));
  const prices: Partial<Record<'onetime' | 'monthly' | 'yearly', number>> = {};
  if (product.price !== null) prices.onetime = product.price;
  if (product.recurringMonthly !== null) prices.monthly = product.recurringMonthly;
  if (product.recurringYearly !== null) prices.yearly = product.recurringYearly;
  const primaryPrice = product.price ?? product.recurringMonthly ?? product.recurringYearly;

  return (
    <article className="space-y-12">
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.name,
            description: product.descriptionShort || product.description,
            ...(product.sku ? { sku: product.sku } : {}),
            image: product.images.map((k) => imageUrl(k, { width: 1200 })),
            category: product.categoryName,
            brand: { '@type': 'Brand', name: settings.name },
            offers: {
              '@type': 'Offer',
              url,
              priceCurrency: 'EUR',
              price: primaryPrice?.toFixed(2),
              availability: availability(product, stockEnabled),
              itemCondition: 'https://schema.org/NewCondition',
              seller: { '@type': 'Organization', name: settings.contact.company || settings.name },
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: settings.name,
                item: absoluteUrl(routes.home(locale)),
              },
              ...(category
                ? [
                    {
                      '@type': 'ListItem',
                      position: 2,
                      name: category.name,
                      item: absoluteUrl(routes.category(locale, category)),
                    },
                  ]
                : []),
              { '@type': 'ListItem', position: category ? 3 : 2, name: product.name, item: url },
            ],
          },
        ]}
      />

      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href={routes.home(locale)}>{tn('home')}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          {category ? (
            <>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href={routes.category(locale, category)}>{category.name}</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
            </>
          ) : null}
          <BreadcrumbItem>
            <BreadcrumbPage>{product.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="grid gap-10 md:grid-cols-2">
        <Gallery
          alt={product.name}
          images={product.images.map((k) => ({
            src: imageUrl(k, { width: 1000, height: 1000, fit: 'contain' }),
            thumb: imageUrl(k, { width: 160, height: 160 }),
          }))}
        />
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {product.isNew ? <Badge className="bg-badge-new">{t('new')}</Badge> : null}
              {product.compareAtPrice ? <Badge variant="destructive">{t('sale')}</Badge> : null}
              {product.digital ? <Badge variant="secondary">{t('digital')}</Badge> : null}
            </div>
            <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>
            {product.descriptionShort ? (
              <p className="text-muted-foreground text-lg">{product.descriptionShort}</p>
            ) : null}
          </div>

          {primaryPrice !== null ? (
            <div className="space-y-1">
              <Price
                amount={primaryPrice}
                compareAt={product.compareAtPrice}
                locale={locale}
                suffix={
                  product.price === null
                    ? product.recurringMonthly !== null
                      ? t('perMonth')
                      : t('perYear')
                    : undefined
                }
                className="text-2xl"
              />
              <p className="text-muted-foreground text-xs">{t('inclVat')}</p>
            </div>
          ) : null}

          {stockEnabled && product.stock !== null ? (
            <p
              className={
                product.stock > 0
                  ? 'text-success text-sm font-medium'
                  : 'text-destructive text-sm font-medium'
              }
            >
              {product.stock <= 0
                ? t('outOfStock')
                : product.stock <= LOW_STOCK
                  ? t('lowStock', { count: product.stock })
                  : t('inStock')}
            </p>
          ) : null}

          <AddToCart
            product={{
              id: product.id,
              name: product.name,
              maxOne: product.maxOne,
              stock: product.stock,
              prices,
            }}
            locale={locale}
            stockEnabled={stockEnabled}
            cartHref={routes.cart(locale)}
          />
          {product.maxOne ? <p className="text-muted-foreground text-sm">{t('maxOne')}</p> : null}

          <ShareButtons url={url} title={product.name} />

          {product.description ? (
            <section aria-labelledby="description" className="space-y-2 border-t pt-6">
              <h2 id="description" className="text-lg font-semibold">
                {t('description')}
              </h2>
              <Markdown>{product.description}</Markdown>
            </section>
          ) : null}

          {attributes.length ? (
            <section aria-labelledby="specifications" className="space-y-2 border-t pt-6">
              <h2 id="specifications" className="text-lg font-semibold">
                {t('specifications')}
              </h2>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
                {attributes.map((a) => (
                  <div key={a.id} className="contents">
                    <dt className="text-muted-foreground">{a.label}</dt>
                    <dd>
                      {a.values.join(', ')}
                      {a.unit ? ` ${a.unit}` : ''}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {product.tags.length ? (
            <ul className="flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <li key={tag}>
                  <Link href={routes.products(locale, { tag })}>
                    <Badge variant="outline">{tag}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      {related.length ? (
        <section aria-labelledby="related" className="space-y-4">
          <h2 id="related" className="text-2xl font-semibold">
            {t('related')}
          </h2>
          <ProductGrid>
            {related.map((p) => (
              <ProductCard key={p.id} product={p} locale={locale} />
            ))}
          </ProductGrid>
        </section>
      ) : null}
    </article>
  );
}
