# 0001. One monorepo with two Next.js apps

- Status: Accepted
- Date: 2026-12-07

## Context

The Community Edition combines two existing projects: the ShopVirge editor (back-office, Next.js Pages Router with Elastic UI) and shop-poc (storefront, Next.js 14 with Zustand). They duplicated API code, types and translations, and the result has to be one open-source project with one setup.

## Decision

One repository, managed with **pnpm workspaces and Turborepo**, with two apps (`apps/storefront`, `apps/admin`) and shared packages (`core`, `ui`, `i18n`, `config`). The apps are deployed separately. Both apps manage one shop: multi-shop support is out of scope (BF-28, _won't have_).

## Consequences

- Shared code (API access, domain types, validation, UI components, texts) is written once and type-checked across both apps in one run.
- The storefront and back-office can scale, deploy and fail independently; the storefront has no login code at all.
- One lockfile and one CI pipeline. Contributors need pnpm (via corepack).
- Two apps that share no runtime state: where they must agree (cache tags), the contract is duplicated on purpose and documented ([caching.md](../architecture/caching.md)).
