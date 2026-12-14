import { SidebarInset, SidebarProvider } from '@shopvirge-ce/ui/components/sidebar';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

import { auth } from '@/auth';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { NoAccess } from '@/components/layout/no-access';
import { ADMIN_GROUPS, canManageShop } from '@/lib/access';
import { AdminProvider, type AdminRuntimeConfig } from '@/lib/admin-context';
import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  if (!session || session.error) redirect('/login?expired=1');
  const shopId = env.shopId;
  if (!canManageShop(session.groups, shopId)) return <NoAccess shopId={shopId} />;

  const config: AdminRuntimeConfig = {
    shopId,
    storefrontUrl: env.storefrontUrl,
    image: env.image,
    user: {
      name: session.user?.name ?? session.username ?? null,
      email: session.user?.email ?? null,
      isAdmin: session.groups.some((g) => (ADMIN_GROUPS as readonly string[]).includes(g)),
    },
  };
  return (
    <AdminProvider config={config}>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>{children}</SidebarInset>
      </SidebarProvider>
    </AdminProvider>
  );
}
