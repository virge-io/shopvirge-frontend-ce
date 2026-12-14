# 0003. Next.js App Router for both apps

- Status: Accepted
- Date: 2026-12-07

## Context

The storefront must be fast and indexable (SEO and social previews, SF-24..28); the back-office is an interactive tool behind a login. The source projects used the Pages Router.

## Decision

Both apps use the **Next.js App Router** with React Server Components, TypeScript in strict mode, Tailwind CSS and shadcn/ui.

- Storefront: server-rendered pages with ISR, Server Actions for cart pricing, ordering and payment, route-level metadata, `sitemap.ts`, `robots.ts` and `opengraph-image.tsx`.
- Back-office: server components for the shell and access checks; client components with TanStack Query and TanStack Table for data-heavy screens.
- Both are built as `standalone` output and run from one Dockerfile.

## Consequences

- SEO features use framework conventions instead of custom code.
- Server Actions keep prices and stock checks on the server without a separate API layer.
- The team must understand the server/client boundary and Next.js caching ([0006](0006-storefront-caching.md)).
