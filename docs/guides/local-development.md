# Local development

Run the backend and its services in Docker, and the two apps with hot reload on your machine.

## Requirements

- Node.js 22 or newer (`.nvmrc`), pnpm via corepack (`corepack enable`)
- Docker with Compose v2
- A checkout of [shopvirge-backend](https://github.com/virge-io/shopvirge-backend) next to this repository (until [PR #172](https://github.com/virge-io/shopvirge-backend/pull/172) is merged: on branch `feat/community-edition`)

## Start

```sh
pnpm install

# backend, postgres and SeaweedFS, the demo data, and mailpit for order emails
docker compose up -d seed mailpit

cp apps/storefront/.env.example apps/storefront/.env.local
cp apps/admin/.env.example apps/admin/.env.local   # fill in AUTH_* for login, see below

pnpm dev
```

| App                    | URL                        |
| ---------------------- | -------------------------- |
| Back-office            | http://localhost:3000      |
| Storefront             | http://localhost:3001      |
| Backend API docs       | http://localhost:8080/docs |
| Mailpit (order emails) | http://localhost:8025      |

`docker compose up -d seed` starts only what the seed depends on (postgres, SeaweedFS, backend); add `mailpit` to catch order emails. Do not start the `storefront` and `admin` containers at the same time as `pnpm dev`: they use the same ports. If they run, stop them with `docker compose stop storefront admin`.

To refresh the storefront cache after changes in the back-office, set the **same** `REVALIDATE_SECRET` in both `.env.local` files.

## Back-office login

Fill in `apps/admin/.env.local`:

```sh
AUTH_SECRET=<openssl rand -base64 32>
AUTH_URL=http://localhost:3000
AUTH_COGNITO_ISSUER=https://cognito-idp.<region>.amazonaws.com/<region>_<pool id>
AUTH_COGNITO_ID=<app client id>
AUTH_COGNITO_SECRET=<only if the app client has a secret>
```

The backend must validate tokens from the same pool: set `COGNITO_REGION`, `COGNITO_USERPOOL_ID` and `COGNITO_CLIENT_ID` in the root `.env` and recreate the backend (`docker compose up -d backend`). Setup in Cognito: [README](../../README.md#back-office-login).

## Everyday commands

| Command          | What it does                                                                                                                 |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`       | Both apps; `pnpm --filter @shopvirge-ce/storefront dev` for one                                                              |
| `pnpm lint`      | ESLint in every package                                                                                                      |
| `pnpm typecheck` | `next typegen` + `tsc --noEmit` (strict)                                                                                     |
| `pnpm test`      | Vitest: `packages/core` (domain logic), `packages/i18n` (message parity), `apps/admin` (mappers, proxy policy, access rules) |
| `pnpm build`     | Production builds (standalone)                                                                                               |
| `pnpm e2e`       | Playwright against the running apps (storefront :3001, back-office :3000); see below                                         |
| `pnpm format`    | Prettier                                                                                                                     |

Turborepo caches results; a second run only repeats what changed.

## End-to-end tests

The Playwright tests in `apps/storefront/e2e` and `apps/admin/e2e` run against a **running** stack with the demo shop: docker compose, or `pnpm dev` with the backend in Docker. Other addresses: `E2E_BASE_URL`.

```sh
pnpm --filter @shopvirge-ce/storefront exec playwright install chromium   # once
pnpm e2e
```

- **Storefront:** catalogue, filters in the URL, search, product page SEO, sitemap, cart, order form up to the payment page, and a phone viewport. The checkout test creates a pending order each run.
- **Back-office, `access`:** route protection and the backend proxy, no account needed.
- **Back-office, `signed-in`:** every page, product filter, creating and deleting a tag, language switch. Skipped until you save a session: `pnpm --filter @shopvirge-ce/admin e2e:login` opens a browser, you sign in with Cognito, and the session (12 hours) is stored in `apps/admin/e2e/.auth/` (git-ignored). Each run leaves a deleted `e2e tag …` in the trash.

CI (`.github/workflows/ci.yml`) runs format check, lint, typecheck, unit tests and builds, then starts the compose stack and runs the e2e tests. The signed-in tests are skipped there because CI has no Cognito account. The e2e job builds the backend from a pinned commit (the head of backend PR #172 these tests ran against), because that PR's branch is deleted when it is merged. Set the repository variable `BACKEND_REF` to a branch, tag or full commit SHA to change it; after #172 is merged, `main` or a release tag.

## Working on the backend

Backend changes are made in the backend repository and must keep hosted ShopVirge working ([ADR 0008](../adr/0008-opt-in-backend-changes.md)). After a change:

```sh
docker compose up -d --build backend
```

After an API change, regenerate the client in [shopvirge-client](https://github.com/virge-io/shopvirge-client), pack it (`npm pack` in `npm/`), replace the tarball in `vendor/` and the version in `packages/core/package.json`, and run `pnpm install`.

## Demo data

- The seed only runs when the shop has no products (`--if-empty`).
- Start over with an empty database and bucket: `docker compose down -v`, then `docker compose up -d seed mailpit`.
- Stripe test keys from `.env` are stored on the shop when the seed creates it. For an existing shop, start over as above.

## Docker builds

Build the app images with `docker compose build storefront admin` or `docker compose up --build`.

If builds fail with DNS errors such as `EAI_AGAIN` (seen on some Linux setups where the Docker bridge has no DNS), build with the host network and start without rebuilding:

```sh
docker build --network host -f docker/next.Dockerfile --build-arg APP=storefront -t shopvirge-storefront .
docker build --network host -f docker/next.Dockerfile --build-arg APP=admin -t shopvirge-admin .
docker build --network host -t shopvirge-backend ../shopvirge-backend
docker tag shopvirge-backend shopvirge-seed     # the seed service runs the same image
docker compose up -d --no-build
```

## Troubleshooting

| Symptom                                               | Cause                                                                                                                                                                                        |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Back-office login page says sign-in is not configured | `AUTH_COGNITO_ISSUER`, `AUTH_COGNITO_ID` or `AUTH_SECRET` is missing                                                                                                                         |
| Cognito shows `redirect_mismatch`                     | The app client lacks the callback URL `http://localhost:3000/auth/callback/cognito`                                                                                                          |
| Cognito discovery fails with 400                      | The pool id lacks its region prefix (`eu-central-1_…`)                                                                                                                                       |
| "Sign-in failed" after entering the password          | Wrong or missing client secret, or the app client lacks the authorization code grant                                                                                                         |
| "No access to this shop"                              | The user is not in `Admins` nor in a group named after the shop id                                                                                                                           |
| Saved changes do not show in the shop                 | `REVALIDATE_SECRET` differs between the apps, or the storefront is not reachable from the back-office (`STOREFRONT_INTERNAL_URL`); the change shows after `REVALIDATE_SECONDS` at the latest |
| Images do not load                                    | `IMAGE_BASE_URL` must be reachable from the browser; check the bucket at http://localhost:8333                                                                                               |
