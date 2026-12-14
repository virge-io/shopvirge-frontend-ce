# Authentication and the backend proxy

The storefront needs no login. The back-office uses **Amazon Cognito** through Auth.js (next-auth v5), and talks to the backend only through its own server-side proxy. See [ADR 0004](../adr/0004-cognito-only-authentication.md) and [ADR 0005](../adr/0005-back-office-backend-proxy.md).

## Login

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Back-office (Next.js)
    participant C as Cognito (hosted UI)
    B->>A: /products (no session)
    A-->>B: 307 /login?callbackUrl=/products
    B->>A: Sign in (server action)
    A-->>B: redirect to Cognito /oauth2/authorize (PKCE)
    B->>C: username / password (+ MFA)
    C-->>B: redirect /auth/callback/cognito?code=…
    B->>A: callback
    A->>C: exchange code (client id + secret) at the token endpoint
    C-->>A: id, access and refresh token
    A-->>B: encrypted session cookie, redirect to /products
```

- Implementation: `apps/admin/src/auth.ts`.
- Auth.js runs under **`/auth`** (`basePath: '/auth'`), the same path as the ShopVirge editor, so existing Cognito app clients work unchanged. The callback URL is `<AUTH_URL>/auth/callback/cognito`.
- Scopes: `openid profile email`. The app client needs the _authorization code_ grant.
- The Cognito provider is only registered when `AUTH_COGNITO_ISSUER` is set. Without it, `/login` explains which variables to set instead of failing.
- With docker compose you only set `COGNITO_REGION`, `COGNITO_USERPOOL_ID`, `COGNITO_CLIENT_ID` (and `COGNITO_CLIENT_SECRET` if the app client has one). Compose derives `AUTH_COGNITO_ISSUER` (`https://cognito-idp.<region>.amazonaws.com/<pool id>`) for the back-office and passes the same values to the backend. The pool id includes the region prefix (`eu-central-1_…`).

## Session

- Strategy: an **encrypted JWT cookie** (`authjs.session-token`), encrypted with `AUTH_SECRET`, valid for at most 12 hours.
- It holds the Cognito access token, its expiry, the refresh token, the user's Cognito groups (`cognito:groups`) and the username.
- **Refresh:** 2 minutes before the access token expires, the server refreshes it at the issuer's OIDC token endpoint, found through `/.well-known/openid-configuration` (no AWS SDK). It uses HTTP Basic client authentication when a client secret is configured. If the refresh fails, the session gets an error and the user is sent to log in again.
- The access token **never reaches browser JavaScript**: the GET handler for `/auth/session` removes it from the response, and the browser never calls the backend directly.

## Access to the shop

Signing in is not enough. `canManageShop()` in `src/lib/access.ts` allows a user who is in:

- the Cognito group `Admins` or `admins` (may manage every shop; mirrors `ADMIN_GROUPS` in the backend), or
- a group named exactly like the shop id (`SHOPVIRGE_SHOP_ID`).

Other users see a "no access" page that names the group they need. The backend applies the same rule to every request, so this check only decides what the UI shows. A few actions, such as deleting an order, are only offered to administrators because the backend only allows them for administrators.

## Route protection (BF-26)

`src/proxy.ts` (Next.js middleware) redirects every page request without a session to `/login?callbackUrl=…`. Excluded are `/api/*` and `/auth/*` (these check the session themselves), `/login` and static files. `callbackUrl` only accepts same-site relative paths, which prevents open redirects (`src/lib/safe-redirect.ts`).

## Backend proxy

The browser calls `/api/backend/<backend path>` on the back-office's own origin. `src/app/api/backend/[...path]/route.ts` then:

1. **Checks the path** against `src/lib/proxy-policy.ts` and refuses anything else with 403:
   - `/shops/{shopId}` and everything under it
   - `/shops/config/{shopId}`
   - `/orders/{orderId}` and `/orders/shop/{shopId}/…`

   This blocks reaching other shops and collection-wide admin routes through the proxy. It also refuses `..` and `//`.

2. **Refuses cross-site mutations** (403): non-GET requests need a same-origin `Origin` header (or `Sec-Fetch-Site` that is not `cross-site`). This is needed because authentication is cookie based.
3. **Adds `Authorization: Bearer <access token>`** from the session (401 when there is no valid session) and forwards `content-type` and `accept`.
4. **Keeps the trailing slash**, because FastAPI treats `/products` and `/products/` as different routes (`skipTrailingSlashRedirect` in `next.config.ts`).
5. Forwards the response status, body, `content-type` and `content-range`, with `cache-control: no-store`.
6. After a **successful mutation**, calls the storefront's `/api/revalidate` with the affected cache tags ([caching.md](caching.md)).

On the client, `createAdminApi` from `packages/core` is pointed at `<origin>/api/backend`, so the back-office code is the same as if it called the backend directly.

**Expired or rejected tokens.** When any request returns 401, the TanStack Query client sends the user to `/login?expired=1&callbackUrl=…` with a full page load. With `expired=1`, the login page does not bounce a signed-in user straight back (that would loop if the backend keeps rejecting the token). The user signs in again explicitly to get fresh tokens.

## Image uploads

Uploads go directly from the browser to S3 with a presigned POST that the backend creates through the proxy (`api.images.upload`). The file itself never passes through the back-office server. See [storage-and-images.md](storage-and-images.md).

## Configuration

| Variable                                  | Purpose                                                               |
| ----------------------------------------- | --------------------------------------------------------------------- |
| `AUTH_COGNITO_ISSUER`                     | `https://cognito-idp.<region>.amazonaws.com/<pool id>`                |
| `AUTH_COGNITO_ID` / `AUTH_COGNITO_SECRET` | App client id and (optional) secret                                   |
| `AUTH_SECRET`                             | Encrypts the session cookie; generate with `openssl rand -base64 32`  |
| `AUTH_URL`                                | Public URL of the back-office, e.g. `http://localhost:3000`           |
| `SHOPVIRGE_SHOP_ID`                       | The shop this back-office manages; also the name of its Cognito group |

Other identity providers (generic OIDC, BF-33) are not implemented. Auth.js would make this a configuration change in the back-office, but the backend validates Cognito tokens only.
