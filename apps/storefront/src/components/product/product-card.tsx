import type { CatalogProduct } from '@shopvirge-ce/core';
import { Badge } from '@shopvirge-ce/ui/components/badge';
import { ImageOff } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { Price } from '@/components/price';
import { routes } from '@/lib/routes';
import { imageUrl } from '@/lib/shop';

export async function ProductCard({
  product,
  locale,
  priority,
}: {
  product: CatalogProduct;
  locale: string;
  priority?: boolean;
}) {
  const t = await getTranslations('product');
  const image = product.images[0];
  const price = product.price ?? product.recurringMonthly ?? product.recurringYearly;
  const suffix =
    product.price === null
      ? product.recurringMonthly !== null
        ? t('perMonth')
        : t('perYear')
      : undefined;
  return (
    <Link
      href={routes.product(locale, product)}
      className="group bg-card text-card-foreground focus-visible:ring-ring flex flex-col overflow-hidden rounded-lg border transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:outline-none"
    >
      <div className="bg-muted relative aspect-square overflow-hidden">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- image hosts and resizing are deployment specific
          <img
            src={imageUrl(image, { width: 600, height: 600 })}
            alt={product.name}
            width={600}
            height={600}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="text-muted-foreground flex size-full items-center justify-center">
            <ImageOff className="size-8" aria-hidden />
          </div>
        )}
        <div className="absolute start-2 top-2 flex gap-1">
          {product.isNew ? <Badge className="bg-badge-new">{t('new')}</Badge> : null}
          {product.compareAtPrice ? <Badge variant="destructive">{t('sale')}</Badge> : null}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <span className="text-muted-foreground text-xs">{product.categoryName}</span>
        <h3 className="line-clamp-2 font-medium">{product.name}</h3>
        <div className="mt-auto pt-2">
          {price !== null ? (
            <Price
              amount={price}
              compareAt={product.compareAtPrice}
              locale={locale}
              suffix={suffix}
            />
          ) : null}
        </div>
      </div>
    </Link>
  );
}

export function ProductGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{children}</div>;
}
