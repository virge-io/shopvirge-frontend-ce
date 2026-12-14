# Contributing

Thanks for helping out. This page covers how to set up, the conventions we follow and what a change needs before it is merged.

## Setup

See [docs/guides/local-development.md](docs/guides/local-development.md). In short:

```sh
corepack enable
pnpm install
docker compose up -d seed mailpit
pnpm dev
```

## Before you open a pull request

```sh
pnpm format:check && pnpm lint && pnpm typecheck && pnpm test
pnpm e2e   # with the stack running, see docs/guides/local-development.md
```

These must pass (CI runs them too). When you change something visible, check it in both apps and in both light and dark mode. Check RTL too if you touch layout: use logical properties such as `ms-*`, `pe-*` and `start-*`, not `ml-*` or `left-*`.

## Conventions

**TypeScript.** Strict mode, no `any`. Domain types live in `packages/core/src/types.ts`; apps never import the generated client types directly, only through `@shopvirge-ce/core` ([ADR 0002](docs/adr/0002-typed-core-over-generated-client.md)).

**Where code goes.**

| Kind of code                                                         | Place                                                                                              |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Talking to the backend, mapping DTOs, money/VAT, catalogue filtering | `packages/core` (pure, unit-tested, no React)                                                      |
| Shared UI components                                                 | `packages/ui` (shadcn/ui; add components with the shadcn CLI, keep them unmodified where possible) |
| Interface texts                                                      | `packages/i18n/messages/*.json`                                                                    |
| App-specific pages and components                                    | `apps/<app>/src`                                                                                   |

**Interface texts.** Never hard-code user-facing strings. Add every key to **both** `*.en.json` and `*.nl.json`; the parity test in `packages/i18n` fails otherwise. In the back-office, a missing key is also a TypeScript error.

**Styling.** Use the semantic theme tokens (`bg-primary`, `text-muted-foreground`, …), never raw colours, so themes keep working ([theming guide](docs/guides/theming.md)).

**Forms.** react-hook-form with the zod schemas from `@shopvirge-ce/core/schemas`, so the storefront, the back-office and the tests validate the same way.

**Server data.** The storefront reads through the cached loaders in `apps/storefront/src/lib/shop.ts`. If you add data that the back-office can change, give it a cache tag ([caching](docs/architecture/caching.md)). The back-office uses TanStack Query hooks from `apps/admin/src/hooks/queries.ts`.

**Secrets.** Nothing secret in the repository: `.env` files are git-ignored. Add new variables to the matching `.env.example` and to the [configuration reference](docs/guides/configuration.md).

## Backend changes

Changes to [shopvirge-backend](https://github.com/virge-io/shopvirge-backend) must not change behaviour for hosted multi-shop ShopVirge. New behaviour is opt-in and off by default, and the full backend test suite must pass ([ADR 0008](docs/adr/0008-opt-in-backend-changes.md)). After an API change, regenerate [shopvirge-client](https://github.com/virge-io/shopvirge-client) and update `packages/core`.

## Requirements and documentation

`docs/ShopVirge Requirements.xlsx` is the source of truth for what the product must do. When a change implements, changes or drops a requirement:

1. update the requirement's status/notes in the workbook and add a row to its _Changelog_ sheet;
2. update [docs/requirements-traceability.md](docs/requirements-traceability.md);
3. update the architecture docs when the change affects them, and add an ADR for decisions that are expensive to reverse.

## Commits and pull requests

- Conventional commit messages: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.
- One topic per pull request. Describe what changed, how you verified it, and what could break.

## License

By contributing you agree that your contributions are licensed under the [Apache License 2.0](LICENSE).
