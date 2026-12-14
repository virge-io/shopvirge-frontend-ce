import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { ProductEditor } from '@/components/products/product-editor';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('products'))('new') };
}

export default function NewProductPage() {
  return <ProductEditor productId={null} />;
}
