'use client';

import { Toaster } from '@shopvirge-ce/ui/components/sonner';
import { TooltipProvider } from '@shopvirge-ce/ui/components/tooltip';
import { ThemeProvider } from 'next-themes';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import type { ReactNode } from 'react';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <NuqsAdapter>
        <TooltipProvider>
          {children}
          <Toaster position="top-center" richColors />
        </TooltipProvider>
      </NuqsAdapter>
    </ThemeProvider>
  );
}
