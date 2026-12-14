'use client';

import { Avatar, AvatarFallback } from '@shopvirge-ce/ui/components/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@shopvirge-ce/ui/components/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@shopvirge-ce/ui/components/sidebar';
import { UI_LOCALES } from '@shopvirge-ce/i18n';
import {
  Boxes,
  ChevronsUpDown,
  ExternalLink,
  FolderTree,
  History,
  KeyRound,
  Languages,
  LayoutDashboard,
  LogOut,
  Moon,
  Package,
  Receipt,
  Settings,
  SlidersHorizontal,
  Sun,
  Tags,
  Trash2,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useTransition } from 'react';

import { useShop } from '@/hooks/queries';
import { setUiLocaleAction, signOutAction } from '@/lib/actions';
import { useAdmin } from '@/lib/admin-context';

type NavKey =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'tags'
  | 'attributes'
  | 'orders'
  | 'settings'
  | 'activity'
  | 'trash'
  | 'apiKeys';

const GROUPS: {
  label: 'catalogue' | 'sales' | 'shop';
  items: { key: NavKey; href: string; icon: LucideIcon }[];
}[] = [
  {
    label: 'catalogue',
    items: [
      { key: 'products', href: '/products', icon: Package },
      { key: 'categories', href: '/categories', icon: FolderTree },
      { key: 'tags', href: '/tags', icon: Tags },
      { key: 'attributes', href: '/attributes', icon: SlidersHorizontal },
    ],
  },
  { label: 'sales', items: [{ key: 'orders', href: '/orders', icon: Receipt }] },
  {
    label: 'shop',
    items: [
      { key: 'settings', href: '/settings', icon: Settings },
      { key: 'activity', href: '/activity', icon: History },
      { key: 'trash', href: '/trash', icon: Trash2 },
      { key: 'apiKeys', href: '/api-keys', icon: KeyRound },
    ],
  },
];

const isActive = (pathname: string, href: string) =>
  href === '/' ? pathname === '/' : pathname.startsWith(href);

export function AppSidebar() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const { storefrontUrl, user } = useAdmin();
  const { data: shop } = useShop();
  const initials = (user.name ?? user.email ?? '?').slice(0, 2).toUpperCase();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/">
                <span className="bg-primary text-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <Boxes className="size-4" />
                </span>
                <span className="grid flex-1 text-start leading-tight">
                  <span className="truncate font-semibold">{shop?.name ?? 'ShopVirge'}</span>
                  <span className="text-muted-foreground truncate text-xs">{t('backOffice')}</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === '/'} tooltip={t('dashboard')}>
                  <Link href="/">
                    <LayoutDashboard /> <span>{t('dashboard')}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {GROUPS.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{t(`group.${group.label}`)}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map(({ key, href, icon: Icon }) => (
                  <SidebarMenuItem key={key}>
                    <SidebarMenuButton asChild isActive={isActive(pathname, href)} tooltip={t(key)}>
                      <Link href={href}>
                        <Icon /> <span>{t(key)}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip={t('viewShop')}>
                  <a href={storefrontUrl} target="_blank" rel="noreferrer">
                    <ExternalLink /> <span>{t('viewShop')}</span>
                  </a>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <UserMenu initials={initials} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function UserMenu({ initials }: { initials: string }) {
  const t = useTranslations('nav');
  const tc = useTranslations('common');
  const { user } = useAdmin();
  const locale = useLocale();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [, startTransition] = useTransition();

  const changeLocale = (value: string) =>
    startTransition(async () => {
      await setUiLocaleAction(value);
      router.refresh();
    });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent">
          <Avatar className="size-8 rounded-lg">
            <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
          </Avatar>
          <span className="grid flex-1 text-start text-sm leading-tight">
            <span className="truncate font-medium">{user.name ?? user.email}</span>
            {user.email ? (
              <span className="text-muted-foreground truncate text-xs">{user.email}</span>
            ) : null}
          </span>
          <ChevronsUpDown className="ms-auto size-4" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuLabel>{user.isAdmin ? t('roleAdmin') : t('roleMember')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/account">
            <UserRound /> {t('account')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Languages /> {tc('language')}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={locale} onValueChange={changeLocale}>
              {UI_LOCALES.map((l) => (
                <DropdownMenuRadioItem key={l} value={l}>
                  {t(`locale.${l}`)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            {theme === 'dark' ? <Moon /> : <Sun />} {tc('theme')}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={theme ?? 'system'} onValueChange={setTheme}>
              <DropdownMenuRadioItem value="light">{tc('light')}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark">{tc('dark')}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system">{tc('system')}</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => startTransition(() => signOutAction())}>
          <LogOut /> {t('signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
