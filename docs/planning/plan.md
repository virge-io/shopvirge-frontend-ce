> **Historical record.** This is the plan as approved at the start, from the [initial prompt](prompt.md). It is not kept up to date. Where the implementation differs:
>
> - **Ports:** the back-office runs on **3000** and the storefront on **3001** (swapped, to match existing Cognito app clients).
> - **Storage:** **SeaweedFS** instead of MinIO, which no longer publishes container images ([ADR 0007](../adr/0007-s3-compatible-storage-seaweedfs.md)). The backend settings are `S3_ENDPOINT_URL` and `S3_PUBLIC_ENDPOINT_URL`.
> - **Backend filters:** `price_min`, `price_max`, `modified_from` and `modified_to` were added; `q` and the order list filters were not needed (search uses the existing `filter` parameter, orders are filtered in the back-office).
> - **Compose:** the backend is built from a sibling checkout by default (`SHOPVIRGE_BACKEND_CONTEXT`); there is no `infra` profile, start `seed mailpit` instead ([local development](../guides/local-development.md)).
> - **Tables:** TanStack Table v9.
> - **Client:** 0.10.0 is vendored as a tarball until it is published ([ADR 0012](../adr/0012-vendored-client-until-published.md)).
> - **Open:** Stripe payment in e2e, Lighthouse and OG-debugger checks, thumbnails (NFR-16).

# ShopVirge Community Edition — Implementation Plan

## Context

We want an open-source (Apache-2.0), **single-shop** ShopVirge: one repo (`shopvirge-frontend-example`) that combines
the PIM/back-office (`~/GIT/shopvirge-editor`, Next 16 Pages Router + Elastic EUI, client-only) and the storefront
(`~/GIT/shop-poc`, Next 14 Pages Router + ISR + Zustand). It runs against `~/GIT/shopvirge-backend` (FastAPI, Apache-2.0)
through `@shopvirge/shopvirge-client` (generated with hey-api, ESM, global `OpenAPI` config). Backend changes must be
**opt-in and default-off** so hosted multi-shop ShopVirge keeps working. `docs/ShopVirge Requirements.xlsx` is the source
of truth. It will be translated to English and refined as described below.

Decisions made with the user:

- pnpm monorepo with 2 Next apps.
- Auth is **Cognito only**: users bring their own pool. The storefront works with no auth.
- Images use S3-compatible storage, with MinIO in compose.
- SF-09 "product type" is redefined as filtering by tags + attribute values.

## Repo layout

```
apps/storefront/      Next 16 App Router, React 19, ISR, public
apps/admin/           Next 16 App Router, next-auth v5 (Cognito), client-heavy
packages/core/        domain types + ShopVirge adapter over the npm client (no React)
packages/ui/          shadcn/ui components, theme tokens (Tailwind v4, CSS vars)
packages/i18n/        UI messages (en, nl), locale helpers
packages/config/      tsconfig/eslint/prettier presets
docker/               Dockerfiles, minio init, env examples
docker-compose.yml    full working stack
docs/                 requirements xlsx, architecture/, adr/, guides
LICENSE (Apache-2.0), NOTICE, README, CONTRIBUTING
```

Tooling: pnpm workspaces + Turborepo, TypeScript strict, ESLint/Prettier, Vitest, Playwright, GitHub Actions CI.

## Stack choices

- **UI:** shadcn/ui in `packages/ui`. All colours, radius and fonts are semantic CSS variables (oklch). `next-themes` handles light/dark (SF-01).
- **Tables (admin):** I recommend **TanStack Table v8** using the shadcn "data-table" pattern (sorting, column visibility, server-side pagination and filters). It is the shadcn standard and I see no better option.
- **Data:** **TanStack Query** for admin data fetching and mutations: caching, retries, loading and error states (BF-24/25).
- **Forms:** react-hook-form + zod, through shadcn Form. The zod schemas live in `packages/core` and are shared with validation (SF-20, BF-21).
- **URL state:** **nuqs**. Filters, sort, page and search live in the URL, so they can be shared and crawled.
- **Zustand:** only for client-local state. The persisted cart (SF-10/18) and UI preferences. Shop config is server data (cached fetch), not Zustand.
- **i18n:** next-intl v4 for UI messages (EN and NL; written so RTL can be added later). Shop _content_ languages map the backend's
  `main/alt1/alt2` slots to ISO codes taken from the shop config.

## packages/core: clean TypeScript interfaces

- Domain types: `Product`, `Category`, `Tag`, `Attribute`, `LocalizedText` (`Record<Locale,string>`), `Money`, `TaxCategory`,
  `CartLine`, `Order`, `OrderStatus`, `ShopConfig`, `Revision`, `ApiKey`.
- Mappers from the generated `types.gen.ts` DTOs to domain types. The slot↔locale mapping is done in this one place.
- `createShopApi({ baseUrl, shopId, token? })` returns a typed facade (`products.list/get/create/update/remove`,
  `categories.*`, `orders.*`, `config.*`, `revisions.*`, `apiKeys.*`). It hides the operationId names and the shopId argument.
  It configures the client's global `OpenAPI`. Storefront calls are public, so a global is safe. In admin, the token resolver is set on the client only.
- Unit tests for the mappers and for price/tax math (Vitest).

## apps/storefront (SEO-first)

- **Routes:**
  - `/` redirects by Accept-Language (proxy/middleware).
  - `/[locale]` home: categories, featured products, new products.
  - `/[locale]/products`: filters for category, tags, attribute values, sort, search `q`, and pagination, all in nuqs.
  - `/[locale]/c/[slug]`: category page.
  - `/[locale]/p/[sku]/[slug]`: product page.
  - `/[locale]/cart`.
  - `/[locale]/checkout/[orderId]`: Stripe Elements; keys come from the shop config, as in shop-poc.
  - `/[locale]/order/[orderId]`: order result.
  - `/[locale]/info/[about|terms|privacy|returns]`.
- **Rendering:**
  - Server Components with ISR (`revalidate` plus `cacheTag` per entity).
  - `POST /api/revalidate` (shared secret) is called by the admin after mutations, so updates appear almost immediately.
  - Filtered listings render dynamically.
- **SEO and social:**
  - `generateMetadata` on every page: canonical URL; hreflang alternates including self and x-default; OpenGraph with `og:locale`; Twitter cards.
  - Dynamic product OG images (`opengraph-image.tsx`, next/og).
  - JSON-LD: Product/Offer, BreadcrumbList, Organization, WebSite+SearchAction.
  - `sitemap.ts` with lastmod and alternates, `robots.ts`, `manifest.ts`.
  - noindex on cart, checkout and order pages.
  - Share button using the Web Share API, with copy-link and social links as fallback.
- **Theming:**
  - `apps/storefront/src/theme/theme.css` overrides `packages/ui` tokens.
  - Presets are selected with `NEXT_PUBLIC_THEME`.
  - Logo, name and banners come from the shop config.
  - `docs/guides/theming.md` explains how a customer restyles the shop without forking components.
- Port the useful logic from shop-poc:
  - cart → quote → order → Stripe flow (`src/components/slugged-pages/cart.tsx`, `src/pages/[lang]/checkout/[id].tsx`)
  - shipping calculation (`src/utils/shipping.ts`)
  - structured data (`src/utils/structuredData.tsx`)
  - language slot mapping (`src/utils/language.ts`)

  Drop JVJ/WFO, PWA and Sentry-specific code.

- Stock display follows the config toggle `enable_stock_on_products` (SF-17). Loading and error states use `loading.tsx` / `error.tsx` (SF-21/22).

## apps/admin (back-office)

- next-auth v5 with the Cognito provider, ported from `shopvirge-editor/auth.ts` (including the refresh-token logic).
  Middleware guards every route (BF-26). Single shop: `SHOPVIRGE_SHOP_ID` env. No ShopSwitcher, no `/admin/accounts`, no HubSpot help.
- **Pages:**
  - Dashboard.
  - Products: table with filters for ID, price range, tax category and modified date (BF-02..07, BF-04 dropped).
  - Product create/edit/delete with translations per language slot, prices with or without VAT, tags, attributes and image upload (ported from `components/productform/*`).
  - Categories and tags CRUD.
  - Attributes and options CRUD.
  - Orders: list, detail and status, with filters (BF-08, 18, 19, 20).
  - Config editor validated with zod (BF-09, 21).
  - Checklist, computed from data (BF-10).
  - Activity, revisions with diff, restore and trash (BF-27; reuse `components/revisions/*` and `utils/revisionDiff.ts`).
  - API keys: mint (shown once), list, revoke (BF-29).
  - Account and logout (BF-12).
  - NL/EN language switch (BF-13).

## Backend changes (`~/GIT/shopvirge-backend`, branch `feat/community-edition`, all default-off)

1. **S3-compatible storage:** optional `S3_ENDPOINT_URL` and `S3_PUBLIC_BASE_URL`, passed to every boto3 client
   (`server/api/helpers.py`, `server/api/endpoints/images/shop.py`). When they are unset, behaviour is unchanged.
2. **Single-shop toggle:** `SINGLE_SHOP_ID`. When it is set, shop creation is refused and shop listings return only that shop.
   Add tests for both modes.
3. **Product list filters** (needed for BF-05/07, both Must/Could):
   - optional `modified_from` / `modified_to` / `price_min` / `price_max` / `q` query params on the product list endpoints
   - order list filters `status` / `created_from` / `created_to`

   These are additive and update the OpenAPI snapshot and access-matrix tests.

4. **Demo seed:** `scripts/seed_demo_catalog.py`. Idempotent: creates the demo shop with categories, tags, attributes, products and images in MinIO.
   It runs as a one-shot compose service.
5. Regenerate `@shopvirge/shopvirge-client` and bump its version. Add an Apache-2.0 LICENSE and a `license` field to the client package.
   Run the full pytest suite to prove nothing existing breaks.

## docker-compose.yml (in this repo)

- **Services:**
  - `postgres`
  - `minio` + `minio-init` (creates buckets, public-read images)
  - `mailpit`
  - `backend` (built from the git context of shopvirge-backend; `docker-compose.override.example.yml` points at a local `../shopvirge-backend` checkout)
  - `seed` (one-shot)
  - `storefront`
  - `admin`
- `.env.example`. Storefront and backend work immediately. The admin needs `AUTH_COGNITO_*` from the user's own pool, as documented in the README.
- `pnpm dev` + `docker compose --profile infra up` for hot-reload development.

## Excel update (`docs/ShopVirge Requirements.xlsx`)

Edit it with `uv run --with openpyxl`. Translate every sheet, header and comment to English. Resolve the review comments:

- remove "if the backend supports it" vagueness
- split BF-01: Cognito = Must; another IdP = Could
- SF-09 → tags/attributes
- SF-15 = sorting
- BF-04 → Won't
- BF-28 multi-shop → Won't
- fill in BF-27/29

**New rows:**

- SF-24 SEO metadata/canonical
- SF-25 structured data
- SF-26 sitemap/robots
- SF-27 localized URLs + hreflang
- SF-28 social sharing + OG images
- SF-29 shareable URL state
- SF-30 customer theming
- SF-31 storefront language switch
- BF-30 category/tag management
- BF-31 image upload
- BF-32 on-demand storefront revalidation
- NFR-11 one-command docker compose
- NFR-12 Apache-2.0
- NFR-13 backward-compatible backend changes
- NFR-14 typed interfaces / strict TS
- NFR-15 Core Web Vitals

openpyxl keeps comments as legacy notes, not threaded comments. The original stays in git history.

## Docs

- `docs/architecture/`: overview (C4-style context/container diagrams), the monorepo and packages, data flow and caching/ISR, i18n, auth, theming, backend changes.
- `docs/adr/`: one ADR per decision above.
- Each requirement ID is mapped to its implementation in `docs/requirements-traceability.md`.
- These docs are updated in every milestone.

## Milestones

1. Excel EN + refinements; repo scaffold (monorepo, LICENSE, CI, packages/config/ui/core); architecture docs skeleton.
2. Backend changes + client regen + docker-compose stack with seed.
3. Storefront: catalogue, SEO, cart, checkout.
4. Admin: auth, products, categories/tags/attributes, orders, config, checklist, revisions, API keys.
5. E2E tests, docs polish, traceability.

## Verification

- `docker compose up` on a clean machine: the storefront at :3000 shows the seeded catalogue; the admin at :3001 logs in with the Cognito vars set; MinIO and Mailpit UIs are reachable.
- Backend: `pytest` is green with the toggles unset (existing behaviour) and set (single-shop/S3 endpoint).
- `pnpm turbo lint typecheck test build` is green.
- Playwright:
  - purchase flow with a Stripe test key (NFR-10)
  - admin product/category CRUD + revision restore, gated on Cognito test credentials
- SEO checks: view the source for metadata/JSON-LD, validate `/sitemap.xml`, run Lighthouse SEO/a11y on the home and product pages, and use an OG debugger on a product URL.
