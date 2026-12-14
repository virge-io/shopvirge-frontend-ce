import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { ProductList } from '@/components/products/product-list';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('nav'))('products') };
}

export default function ProductsPage() {
  return <ProductList />;
}
