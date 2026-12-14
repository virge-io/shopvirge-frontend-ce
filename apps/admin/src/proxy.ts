import { NextResponse } from 'next/server';

import { auth } from '@/auth';

/**
 * Route guard (BF-26): every page requires a session; the session cookie is refreshed on the way.
 * API routes check the session themselves and answer 401 instead of redirecting.
 */
export default auth((req) => {
  if (!req.auth) {
    const login = new URL('/login', req.nextUrl.origin);
    const target = req.nextUrl.pathname + req.nextUrl.search;
    if (target !== '/') login.searchParams.set('callbackUrl', target);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
});

export const config = {
  matcher: [
    '/((?!api/|auth/|login|_next/static|_next/image|favicon.ico|icon.svg|.*\\.[a-z0-9]+$).*)',
  ],
};
