import { negotiateLocale } from '@shopvirge-ce/core';
import type { NextRequest } from 'next/server';

import { getSettings } from '@/lib/shop';

/** `/` redirects to the best matching shop language (SF-27). */
export async function GET(request: NextRequest) {
  let target = 'en';
  try {
    const settings = await getSettings();
    target = negotiateLocale(
      request.headers.get('accept-language'),
      settings.languages.map((l) => l.locale),
      settings.defaultLocale,
    );
  } catch {
    /* backend unavailable: fall through to the default; the page renders an error state */
  }
  // Relative Location: request.url carries the server's bind address (0.0.0.0 in Docker), not the
  // public host, so an absolute URL would point visitors to the wrong place behind a proxy.
  return new Response(null, {
    status: 307,
    headers: { Location: `/${target}${request.nextUrl.search}`, Vary: 'Accept-Language' },
  });
}
