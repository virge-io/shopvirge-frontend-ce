'use client';

import { cn } from '@shopvirge-ce/ui/lib/utils';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Navigation link that marks the active section (SF-13). */
export function NavLink({
  href,
  children,
  exact,
}: {
  href: string;
  children: React.ReactNode;
  exact?: boolean;
}) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'hover:text-foreground text-sm font-medium transition-colors',
        active ? 'text-foreground' : 'text-muted-foreground',
      )}
    >
      {children}
    </Link>
  );
}
