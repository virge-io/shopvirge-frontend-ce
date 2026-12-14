# Architecture overview

ShopVirge Community Edition (CE) is a storefront and a back-office for **one** shop on the ShopVirge backend. This page gives the big picture; each topic has its own page.

| Topic                                     | Page                                           |
| ----------------------------------------- | ---------------------------------------------- |
| Storefront: routes, rendering, SEO        | [storefront.md](storefront.md)                 |
| Back-office: pages, data layer            | [back-office.md](back-office.md)               |
| Login, sessions and the backend proxy     | [auth.md](auth.md)                             |
| Caching and on-demand revalidation        | [caching.md](caching.md)                       |
| Cart, orders and Stripe payments          | [checkout.md](checkout.md)                     |
| Interface languages and content languages | [i18n.md](i18n.md)                             |
| Image storage and image URLs              | [storage-and-images.md](storage-and-images.md) |
| Changes made to the backend for CE        | [backend-changes.md](backend-changes.md)       |
| Decisions and their reasons               | [../adr/README.md](../adr/README.md)           |

## Context

```mermaid
flowchart LR
    customer([Customer]) -->|browses, orders| storefront
    manager([Shop manager]) -->|manages shop| admin
    subgraph CE[ShopVirge Community Edition]
        storefront[Storefront<br/>Next.js]
        admin[Back-office<br/>Next.js]
    end
    storefront -->|REST, public routes| backend[(ShopVirge backend<br/>FastAPI + PostgreSQL)]
    admin -->|REST, Cognito token| backend
    admin -->|login| cognito[Amazon Cognito<br/>your user pool]
    backend -->|validates tokens| cognito
    storefront -->|payments| stripe[Stripe]
    backend -->|payment intents| stripe
    backend --> s3[(S3-compatible storage<br/>images)]
    storefront -.->|image URLs| s3
    backend -->|order mail| smtp[SMTP]
```

The backend is the ShopVirge backend, unchanged for hosted multi-shop ShopVirge. CE switches on a few opt-in settings ([backend-changes.md](backend-changes.md)).

## Containers (docker compose)

```mermaid
flowchart TB
    subgraph host[Docker host]
        admin[admin :3000]
        storefront[storefront :3001]
        backend[backend :8080]
        seed[seed<br/>one-shot]
        postgres[(postgres)]
        s3[(s3 · SeaweedFS :8333)]
        mailpit[mailpit :8025]
    end
    admin --> backend
    admin -->|revalidate| storefront
    storefront --> backend
    storefront -->|OG images, internal| s3
    backend --> postgres
    backend --> s3
    backend --> mailpit
    seed --> backend
```

| Service               | Image                               | Role                                                                                                               |
| --------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `postgres`            | `postgres:17-alpine`                | Backend database                                                                                                   |
| `s3`                  | `chrislusf/seaweedfs`               | S3-compatible image storage with a public-read bucket ([ADR 0007](../adr/0007-s3-compatible-storage-seaweedfs.md)) |
| `mailpit`             | `axllent/mailpit`                   | Catches order emails                                                                                               |
| `backend`             | built from `shopvirge-backend`      | REST API, in single-shop mode                                                                                      |
| `seed`                | same image as the backend           | Creates the demo shop once (`--if-empty`)                                                                          |
| `storefront`, `admin` | built from `docker/next.Dockerfile` | Next.js standalone servers                                                                                         |

## Monorepo

```text
apps/storefront ──┐
apps/admin ───────┼──> packages/core ──> @shopvirge/shopvirge-client (generated)
                  ├──> packages/ui
                  └──> packages/i18n
```

- **`packages/core`** is the only code that knows the backend's API shape. It turns generated DTOs into clean domain types (`Product`, `Category`, `Order`, `Translations`, …) and offers two facades: `createStorefrontApi` (public routes) and `createAdminApi` (authenticated routes). It also holds pure logic: money/VAT, cart pricing, catalogue filtering/sorting/pagination, the launch checklist, revision diffs and the shared zod schemas ([ADR 0002](../adr/0002-typed-core-over-generated-client.md)).
- **`packages/ui`** contains shadcn/ui components and the design tokens. All colours, radii and fonts are CSS variables, so a theme is a CSS file ([theming guide](../guides/theming.md)).
- **`packages/i18n`** contains the interface texts for both apps in English and Dutch.
- **`packages/config`** contains shared TypeScript, ESLint and Prettier presets.

Turborepo runs `build`, `lint`, `typecheck` and `test` across the packages.

## Main flows

**Browsing the shop.** Storefront Server Components read settings, categories and the catalogue through cached loaders. The catalogue for a language is fetched once and cached; filters, sorting and pagination run on it in `packages/core` ([caching.md](caching.md), [storefront.md](storefront.md)).

**Editing in the back-office.** The browser calls the admin's own `/api/backend/*` route. That route adds the user's Cognito access token on the server and forwards the request to the backend. After a successful change it tells the storefront which cache tags to refresh, so the change is live within seconds ([auth.md](auth.md), [caching.md](caching.md)).

**Ordering.** The cart lives in the browser (localStorage). At checkout the storefront prices the cart again on the server, creates the order in the backend, and pays it with Stripe Elements. The backend verifies the payment before it completes the order ([checkout.md](checkout.md)).

## Quality attributes

| Attribute              | How                                                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEO and social sharing | Server rendering, localized URLs with hreflang, canonical URLs, JSON-LD, sitemap, OG images ([storefront.md](storefront.md))                      |
| Performance            | ISR with cache tags, minimal client JavaScript in the storefront. Open: image thumbnails (NFR-16, [storage-and-images.md](storage-and-images.md)) |
| Security               | Tokens stay on the server, the backend proxy only allows this shop's routes, CSRF origin check, no secrets in the repository ([auth.md](auth.md)) |
| Type safety            | Strict TypeScript; typed domain model in `packages/core`; typed back-office texts (a missing key is a compile error)                              |
| Customisability        | Themes as CSS files; shop texts, logo and toggles come from the shop configuration                                                                |
