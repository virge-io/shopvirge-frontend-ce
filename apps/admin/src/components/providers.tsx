'use client';

import { ShopApiError } from '@shopvirge-ce/core';
import { Toaster } from '@shopvirge-ce/ui/components/sonner';
import { TooltipProvider } from '@shopvirge-ce/ui/components/tooltip';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { useState, type ReactNode } from 'react';

function onAuthError(error: unknown) {
  if (error instanceof ShopApiError && error.status === 401 && typeof window !== 'undefined') {
    const callbackUrl = encodeURIComponent(window.location.pathname + window.location.search);
    // A full page load is intended: it runs the auth proxy again and drops all cached admin data.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/login?expired=1&callbackUrl=${callbackUrl}`);
  }
}

function makeQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({ onError: onAuthError }),
    mutationCache: new MutationCache({ onError: onAuthError }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // Client errors (validation, not found, forbidden) do not get better by retrying.
        retry: (count, error) =>
          !(error instanceof ShopApiError && error.status >= 400 && error.status < 500) &&
          count < 2,
      },
    },
  });
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(makeQueryClient);
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <NuqsAdapter>
          <TooltipProvider>
            {children}
            <Toaster position="bottom-right" richColors />
          </TooltipProvider>
        </NuqsAdapter>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
