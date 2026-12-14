import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { OrderList } from '@/components/orders/order-list';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('nav'))('orders') };
}

export default function OrdersPage() {
  return <OrderList />;
}
