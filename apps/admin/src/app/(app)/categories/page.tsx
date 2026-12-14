import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { CategoryList } from '@/components/categories/category-list';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('nav'))('categories') };
}

export default function CategoriesPage() {
  return <CategoryList />;
}
