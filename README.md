# ShopVirge Community Edition

An open-source (Apache-2.0) web shop for **one** shop, built on the [ShopVirge backend](https://github.com/virge-io/shopvirge-backend):

- **Storefront**: a fast, SEO- and social-friendly shop with catalogue, filters, cart and Stripe checkout, in every language the shop is configured for.
- **Back-office**: manage products, categories, tags, attributes, orders, settings, revisions and API keys. You log in with your own Amazon Cognito user pool.

Both are Next.js apps in one pnpm monorepo. One `docker compose up` starts the complete stack with a demo shop.

## Quick start

> **Already have a shop on hosted ShopVirge?** You only need the storefront: see [Your own storefront for a hosted shop](docs/guides/hosted-shop.md).

Requirements: Docker with Compose v2. Clone [`shopvirge-backend`](https://github.com/virge-io/shopvirge-backend) next to this repository, or point `SHOPVIRGE_BACKEND_CONTEXT` at it.

```sh
cp .env.example .env          # optional: Cognito for the back-office, Stripe test keys
docker compose up --build
```

| Service          | URL                        |
| ---------------- | -------------------------- |
| Back-office      | http://localhost:3000      |
| Storefront       | http://localhost:3001      |
| Backend API docs | http://localhost:8080/docs |
| Mail (Mailpit)   | http://localhost:8025      |
| S3 (SeaweedFS)   | http://localhost:8333      |

The `seed` service creates the bilingual (EN/NL) demo shop "Virge Outdoor" on first start: 3 categories, 4 tags, 3 attributes, 12 products with images. It does nothing when the shop already has products.

The storefront works without any configuration. To sign in to the back-office you need a Cognito user pool: see [Back-office login](#back-office-login).

> This stack uses development credentials. Do not expose it to the internet as it is.

## Back-office login

The back-office uses Amazon Cognito (bring your own user pool). The backend validates the same tokens, so both use the same pool and app client.

1. In your Cognito app client:
   - allowed callback URL: `http://localhost:3000/auth/callback/cognito` (the same path as the ShopVirge editor, so existing app clients work)
   - OAuth grant type _authorization code_, scopes `openid`, `profile`, `email`
2. Give your user access: either the Cognito group `Admins` (all shops), or a group named exactly like the shop id (`SHOP_ID`, default `51799a20-6a7c-4867-9545-fed56051a203`).
3. Set these in `.env` and run `docker compose up -d backend admin`:

   ```sh
   COGNITO_REGION=eu-central-1
   COGNITO_USERPOOL_ID=eu-central-1_XXXXXXXXX   # including the region prefix
   COGNITO_CLIENT_ID=...
   COGNITO_CLIENT_SECRET=...                    # only if the app client has a secret
   AUTH_SECRET=...                              # openssl rand -base64 32
   ```

Details: [docs/architecture/auth.md](docs/architecture/auth.md).

## Payments

Checkout uses Stripe with the shop's own keys. For the demo shop, set Stripe **test** keys in `.env` (`STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`) _before_ the shop is first seeded. The keys are stored on the shop in the backend. See [docs/architecture/checkout.md](docs/architecture/checkout.md).

## Development

Requirements: Node 22+ and pnpm (via `corepack enable`).

```sh
pnpm install
docker compose up -d seed mailpit   # postgres, S3 and the backend, the demo data, and mailpit
pnpm dev                      # admin on :3000, storefront on :3001, with hot reload
```

Copy `apps/storefront/.env.example` and `apps/admin/.env.example` to `.env.local` in each app first. Full guide: [docs/guides/local-development.md](docs/guides/local-development.md).

| Command                                      | What it does                                                                                                       |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `pnpm dev`                                   | Both apps in development mode                                                                                      |
| `pnpm build`                                 | Production builds                                                                                                  |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` | ESLint, strict TypeScript, Vitest                                                                                  |
| `pnpm e2e`                                   | Playwright end-to-end tests against the running stack ([guide](docs/guides/local-development.md#end-to-end-tests)) |
| `pnpm format`                                | Prettier                                                                                                           |

## Repository layout

```text
apps/
├── storefront/     Next.js shop (App Router, ISR, SEO, Stripe)
└── admin/          Next.js back-office (Cognito, TanStack Query/Table)
packages/
├── core/           typed domain model and API facade over @shopvirge/shopvirge-client
├── ui/             shadcn/ui components and theme tokens
├── i18n/           interface texts (EN, NL)
└── config/         shared TypeScript, ESLint and Prettier config
docker/             Dockerfile for both apps, SeaweedFS config
vendor/             shopvirge-client tarball (until 0.10.0 is published on npm)
docs/               architecture, decisions (ADRs), guides, requirements
```

## Documentation

- [Architecture overview](docs/architecture/overview.md): the big picture, with links to every topic
- [Architecture decisions](docs/adr/README.md)
- Guides: [your own storefront for a hosted shop](docs/guides/hosted-shop.md), [theming](docs/guides/theming.md), [configuration reference](docs/guides/configuration.md), [local development](docs/guides/local-development.md)
- Requirements: [`docs/ShopVirge Requirements.xlsx`](docs/ShopVirge%20Requirements.xlsx) (source of truth) and [traceability](docs/requirements-traceability.md)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[Apache License 2.0](LICENSE). See [NOTICE](NOTICE).
