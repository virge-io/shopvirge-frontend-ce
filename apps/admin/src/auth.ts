/**
 * Back-office authentication: Auth.js (next-auth v5) with Amazon Cognito (bring your own user pool).
 *
 * - The session is an encrypted JWT cookie holding the Cognito access and refresh tokens.
 * - Access tokens are refreshed through the issuer's OIDC token endpoint shortly before they expire.
 * - The access token never reaches browser JavaScript: it is stripped from /auth/session and
 *   only used server-side by the /api/backend proxy (see docs/architecture/auth.md).
 */
import NextAuth, { type Session } from 'next-auth';
import type { JWT } from 'next-auth/jwt';
import Cognito from 'next-auth/providers/cognito';

const REFRESH_MARGIN_MS = 2 * 60 * 1000;

interface TokenEndpointResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
}

let tokenEndpoint: Promise<string> | null = null;
function discoverTokenEndpoint(issuer: string): Promise<string> {
  tokenEndpoint ??= fetch(`${issuer.replace(/\/+$/, '')}/.well-known/openid-configuration`)
    .then((res) => {
      if (!res.ok) throw new Error(`OIDC discovery failed (${res.status})`);
      return res.json() as Promise<{ token_endpoint: string }>;
    })
    .then((doc) => doc.token_endpoint)
    .catch((err: unknown) => {
      tokenEndpoint = null;
      throw err;
    });
  return tokenEndpoint;
}

async function refreshAccessToken(token: JWT): Promise<JWT> {
  const issuer = process.env.AUTH_COGNITO_ISSUER;
  const clientId = process.env.AUTH_COGNITO_ID;
  const clientSecret = process.env.AUTH_COGNITO_SECRET;
  if (!issuer || !clientId || !token.refreshToken)
    return { ...token, error: 'RefreshAccessTokenError' };
  try {
    const headers: Record<string, string> = { 'content-type': 'application/x-www-form-urlencoded' };
    if (clientSecret) headers.authorization = `Basic ${btoa(`${clientId}:${clientSecret}`)}`;
    const res = await fetch(await discoverTokenEndpoint(issuer), {
      method: 'POST',
      headers,
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: clientId,
        refresh_token: token.refreshToken,
      }),
    });
    if (!res.ok) throw new Error(`Token refresh failed (${res.status})`);
    const data = (await res.json()) as TokenEndpointResponse;
    return {
      ...token,
      accessToken: data.access_token,
      accessTokenExpires: Date.now() + data.expires_in * 1000,
      refreshToken: data.refresh_token ?? token.refreshToken,
      error: undefined,
    };
  } catch (err) {
    console.error('[auth] refreshing the access token failed', err);
    return { ...token, error: 'RefreshAccessTokenError' };
  }
}

export const { auth, handlers, signIn, signOut } = NextAuth({
  // Without a configured user pool the login page explains what to set; registering the provider
  // anyway would make every /auth request fail on the missing issuer.
  // Same path as the ShopVirge editor, so existing Cognito app clients work unchanged:
  // callback URL <AUTH_URL>/auth/callback/cognito.
  basePath: '/auth',
  providers: process.env.AUTH_COGNITO_ISSUER
    ? [Cognito({ authorization: { params: { scope: 'openid profile email' } } })]
    : [],
  trustHost: true,
  pages: { signIn: '/login', error: '/login' },
  session: { strategy: 'jwt', maxAge: 12 * 60 * 60 },
  callbacks: {
    jwt({ token, account, profile }) {
      if (account && profile) {
        const groups = profile['cognito:groups'];
        return {
          ...token,
          accessToken: account.access_token,
          accessTokenExpires: (account.expires_at ?? 0) * 1000,
          refreshToken: account.refresh_token,
          groups: Array.isArray(groups) ? groups.map(String) : [],
          username: (profile['cognito:username'] as string | undefined) ?? profile.sub ?? undefined,
        };
      }
      if (!token.accessTokenExpires || Date.now() < token.accessTokenExpires - REFRESH_MARGIN_MS)
        return token;
      return refreshAccessToken(token);
    },
    session({ session, token }): Session {
      return {
        ...session,
        accessToken: token.accessToken,
        groups: token.groups ?? [],
        username: token.username,
        error: token.error,
      };
    },
  },
});

declare module 'next-auth' {
  interface Session {
    /** Server-side only: removed from /auth/session responses. */
    accessToken?: string;
    groups: string[];
    username?: string;
    error?: 'RefreshAccessTokenError';
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    accessToken?: string;
    accessTokenExpires?: number;
    refreshToken?: string;
    groups?: string[];
    username?: string;
    error?: 'RefreshAccessTokenError';
  }
}
