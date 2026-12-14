import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { OrderDetail } from '@/components/orders/order-detail';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('orders'))('detailTitle') };
}

export default async function OrderPage({ params }: PageProps<'/orders/[id]'>) {
  const { id } = await params;
  return <OrderDetail orderId={id} />;
}
