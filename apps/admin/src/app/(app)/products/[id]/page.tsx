import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { ProductEditor } from '@/components/products/product-editor';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('products'))('edit') };
}

export default async function EditProductPage({ params }: PageProps<'/products/[id]'>) {
  const { id } = await params;
  return <ProductEditor productId={id} />;
}
