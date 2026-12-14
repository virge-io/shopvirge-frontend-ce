# Configuration reference

All configuration is read from environment variables **at runtime**. Nothing is baked into the build, so one Docker image works for any shop. Secrets stay on the server; neither app has `NEXT_PUBLIC_*` variables.

There are three places to set them:

| How you run it   | File                                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------- |
| docker compose   | `.env` in the repository root (template: `.env.example`). Compose maps these to the variables of each service. |
| `pnpm dev`       | `apps/storefront/.env.local` and `apps/admin/.env.local` (templates: `.env.example` in each app)               |
| Your own hosting | The environment of each container or process                                                                   |

## docker compose (`.env`)

Everything is optional: without a `.env` the stack starts with the demo shop and the back-office shows how to configure login.

| Variable                                                                                    | Default                                | Purpose                                                                                                    |
| ------------------------------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `COGNITO_REGION`                                                                            | `eu-central-1`                         | Region of your Cognito user pool                                                                           |
| `COGNITO_USERPOOL_ID`                                                                       | none                                   | User pool id, including the region prefix (`eu-central-1_…`)                                               |
| `COGNITO_CLIENT_ID`                                                                         | none                                   | App client id                                                                                              |
| `COGNITO_CLIENT_SECRET`                                                                     | none                                   | Only if the app client has a secret                                                                        |
| `AUTH_SECRET`                                                                               | a fixed development value              | Encrypts the back-office session cookie. Set your own (`openssl rand -base64 32`) outside your own machine |
| `ADMIN_URL`                                                                                 | `http://localhost:3000`                | Public URL of the back-office (Auth.js callback, CSRF origin). Keep it in line with `ADMIN_PORT`           |
| `STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`                                               | none                                   | Stripe **test** keys, stored on the demo shop when it is first seeded                                      |
| `THEME`                                                                                     | `default`                              | Storefront preset: `default`, `ocean`, `forest`, `sunset`                                                  |
| `STOREFRONT_URL`                                                                            | `http://localhost:3001`                | Public URL of the shop. Keep it in line with `STOREFRONT_PORT`                                             |
| `REVALIDATE_SECONDS`                                                                        | `300`                                  | Maximum age of cached storefront data                                                                      |
| `REVALIDATE_SECRET`                                                                         | a fixed development value              | Shared by the back-office and the storefront for on-demand revalidation                                    |
| `SHOP_ID`                                                                                   | `51799a20-6a7c-4867-9545-fed56051a203` | The single shop of this deployment                                                                         |
| `SESSION_SECRET`                                                                            | a fixed development value              | Backend session secret                                                                                     |
| `SHOPVIRGE_BACKEND_CONTEXT`                                                                 | `../shopvirge-backend`                 | Where to build the backend from: a directory or a git URL                                                  |
| `ADMIN_PORT`, `STOREFRONT_PORT`, `BACKEND_PORT`, `POSTGRES_PORT`, `S3_PORT`, `MAILPIT_PORT` | 3000, 3001, 8080, 5432, 8333, 8025     | Host ports                                                                                                 |

## Storefront

| Variable                  | Required                       | Default                                  | Purpose                                                                                                 |
| ------------------------- | ------------------------------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `SHOPVIRGE_API_URL`       |                                | `http://localhost:8080`                  | Backend base URL, as reachable from the storefront server                                               |
| `SHOPVIRGE_SHOP_ID`       | yes                            |                                          | The shop to show                                                                                        |
| `SITE_URL`                |                                | `http://localhost:3001`                  | Public URL: canonical URLs, sitemap, OpenGraph                                                          |
| `IMAGE_MODE`              |                                | `direct`                                 | `direct` or `serverless-image-handler` ([storage-and-images.md](../architecture/storage-and-images.md)) |
| `IMAGE_BASE_URL`          |                                | `http://localhost:8333/shopvirge-images` | Public base URL of images                                                                               |
| `IMAGE_INTERNAL_BASE_URL` |                                | `IMAGE_BASE_URL`                         | Image base URL reachable from the server, for OG images (Docker: `http://s3:8333/shopvirge-images`)     |
| `IMAGE_BUCKET`            | for `serverless-image-handler` |                                          | Bucket name for the image handler                                                                       |
| `THEME`                   |                                | `default`                                | Theme preset ([theming guide](theming.md))                                                              |
| `REVALIDATE_SECONDS`      |                                | `300`                                    | Maximum age of cached data                                                                              |
| `REVALIDATE_SECRET`       | for on-demand refresh          |                                          | Protects `POST /api/revalidate`; without it the endpoint refuses every request                          |
| `PORT`, `HOSTNAME`        |                                | `3000`, `0.0.0.0` in Docker              | Next.js server; compose sets `PORT=3001`                                                                |

## Back-office

| Variable                                       | Required              | Default                 | Purpose                                                                                        |
| ---------------------------------------------- | --------------------- | ----------------------- | ---------------------------------------------------------------------------------------------- |
| `SHOPVIRGE_API_URL`                            |                       | `http://localhost:8080` | Backend base URL, as reachable from the back-office server                                     |
| `SHOPVIRGE_SHOP_ID`                            | yes                   |                         | The shop to manage; also the name of its Cognito group                                         |
| `AUTH_SECRET`                                  | yes, for login        |                         | Encrypts the session cookie                                                                    |
| `AUTH_URL`                                     |                       |                         | Public URL of the back-office, e.g. `http://localhost:3000`                                    |
| `AUTH_COGNITO_ISSUER`                          | yes, for login        |                         | `https://cognito-idp.<region>.amazonaws.com/<pool id>`                                         |
| `AUTH_COGNITO_ID`                              | yes, for login        |                         | App client id                                                                                  |
| `AUTH_COGNITO_SECRET`                          | if the client has one |                         | App client secret                                                                              |
| `STOREFRONT_URL`                               |                       | `http://localhost:3001` | Links to the shop ("view in shop")                                                             |
| `STOREFRONT_INTERNAL_URL`                      |                       | `STOREFRONT_URL`        | Storefront URL reachable from this server, for revalidation (Docker: `http://storefront:3001`) |
| `REVALIDATE_SECRET`                            | for on-demand refresh |                         | Must equal the storefront's                                                                    |
| `IMAGE_MODE`, `IMAGE_BASE_URL`, `IMAGE_BUCKET` |                       | as storefront           | Image previews                                                                                 |
| `PORT`                                         |                       | `3000`                  | Next.js server                                                                                 |

Without `AUTH_COGNITO_ISSUER`, `AUTH_COGNITO_ID` and `AUTH_SECRET`, the login page shows which variables are missing.

## Backend

The backend has its own settings (`server/settings.py` in shopvirge-backend). The ones that matter for the Community Edition are in the `x-backend-env` block of `docker-compose.yml`, and the CE-specific ones are described in [backend-changes.md](../architecture/backend-changes.md): `SINGLE_SHOP_ID`, `S3_ENDPOINT_URL`, `S3_PUBLIC_ENDPOINT_URL`. For token validation the backend needs `AWS_COGNITO_REGION`, `AWS_COGNITO_USERPOOL_ID` and `AWS_COGNITO_CLIENT_ID`; compose fills them from the `COGNITO_*` variables above.

## Production checklist

- Set your own `AUTH_SECRET`, `REVALIDATE_SECRET` and `SESSION_SECRET`.
- Replace the SeaweedFS development credentials in `docker/seaweedfs/s3.json`, or use another S3 store.
- Set `SITE_URL` / `STOREFRONT_URL` and `AUTH_URL` / `ADMIN_URL` to the public HTTPS URLs, and add the back-office callback URL to your Cognito app client.
- Use Stripe live keys only after testing with test keys.
- Do not expose PostgreSQL, SeaweedFS or Mailpit ports publicly; use a real SMTP server instead of Mailpit.
