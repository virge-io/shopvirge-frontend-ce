import { Separator } from '@shopvirge-ce/ui/components/separator';
import { SidebarTrigger } from '@shopvirge-ce/ui/components/sidebar';
import { cn } from '@shopvirge-ce/ui/lib/utils';
import type { ReactNode } from 'react';

/** Sticky page header with the sidebar toggle, a title and page actions. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="bg-background/95 sticky top-0 z-10 flex min-h-14 shrink-0 items-center gap-2 border-b px-4 backdrop-blur">
      <SidebarTrigger className="-ms-1" />
      <Separator orientation="vertical" className="me-2 data-[orientation=vertical]:h-4" />
      <div className="min-w-0 flex-1 py-2">
        <h1 className="truncate text-lg font-semibold">{title}</h1>
        {description ? (
          <p className="text-muted-foreground truncate text-sm">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function PageBody({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6', className)}>{children}</div>
  );
}
