# Backend changes for the Community Edition

The Community Edition runs on the regular [ShopVirge backend](https://github.com/virge-io/shopvirge-backend). The changes it needed are in the branch `feat/community-edition` ([PR #172](https://github.com/virge-io/shopvirge-backend/pull/172)), API version **0.10.0**.

Rule ([ADR 0008](../adr/0008-opt-in-backend-changes.md)): **hosted multi-shop ShopVirge must behave exactly as before.** New behaviour is switched on by settings that default to off; the other changes are additive. The full backend test suite passes with the settings unset.

## Opt-in settings

| Setting                  | Default | Effect when set                                                                                                                                                    |
| ------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SINGLE_SHOP_ID`         | unset   | Single-shop mode. `POST /shops` is refused (403); `GET /shops` and `GET /shops/my-shops` return only this shop.                                                    |
| `S3_ENDPOINT_URL`        | unset   | All S3 clients talk to this endpoint with path-style addressing (SeaweedFS, MinIO, …) instead of AWS.                                                              |
| `S3_PUBLIC_ENDPOINT_URL` | unset   | Presigned upload URLs are signed for this address, the one browsers can reach (e.g. `http://localhost:8333`), while the backend uses `S3_ENDPOINT_URL` internally. |

S3 client construction is now in one place: `server/services/s3.py`. Without the two S3 settings it creates exactly the same clients as before.

## Additive changes

| Change                                                                       | Why                                                                                                                                                                                                                                                                                                                             |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /shops/{shop_id}/catalog/categories` (public, `list_public_categories`) | The storefront needs category navigation without credentials; the existing category list requires authentication. Returns categories ordered by `order_number`, 404 for an unknown shop. Exposes the same kind of data as the existing public product routes, and is declared in `PUBLIC_SHOP_ROUTES` of the shop-scoping test. |
| `price_min`, `price_max`, `modified_from`, `modified_to` on the product list | Back-office filters BF-05 and BF-07. Dates are interpreted in UTC. The back-office currently filters these in the browser; the parameters are available for API and MCP users.                                                                                                                                                  |
| Cart prices (`POST /shops/{id}/prices/`) returned in request order           | The response order was undefined, which made a test flaky.                                                                                                                                                                                                                                                                      |
| `scripts/seed_demo_catalog.py`, copied into the Docker image                 | Creates the bilingual demo shop "Virge Outdoor" with images. `--if-empty` makes it safe to run on every start; it creates the S3 bucket and CORS rule when `S3_ENDPOINT_URL` is set, and stores Stripe test keys from `DEMO_STRIPE_PUBLIC_KEY` / `DEMO_STRIPE_SECRET_KEY` on a new shop.                                        |
| Version 0.10.0, OpenAPI snapshot and access matrix regenerated               | The API contract tests require it.                                                                                                                                                                                                                                                                                              |

Tests: `tests/unit_tests/api/test_community_edition.py` covers single-shop on and off, the filters, the S3 client arguments, the public categories route and the seed.

## Client

[`@shopvirge/shopvirge-client`](https://github.com/virge-io/shopvirge-client) 0.10.0 is regenerated from this API ([PR #12](https://github.com/virge-io/shopvirge-client/pull/12)) and now carries the Apache-2.0 license. Until it is published on npm, this repository uses a packed copy in `vendor/` ([ADR 0012](../adr/0012-vendored-client-until-published.md)).

## Running against the backend

docker compose builds the backend from `SHOPVIRGE_BACKEND_CONTEXT`: by default a sibling checkout (`../shopvirge-backend`), or a git URL such as `https://github.com/virge-io/shopvirge-backend.git#main`. Until PR #172 is merged, that checkout must be on `feat/community-edition`.

The settings compose passes to the backend are in the `x-backend-env` block of `docker-compose.yml`: single-shop mode, S3 to SeaweedFS, SMTP to Mailpit, MCP off, and the Cognito pool for token validation.

## Gaps found while building CE

Not changed, but worth a backend change later:

- No Stripe webhook: an order is settled when the customer returns from Stripe ([checkout.md](checkout.md)).
- The public order route lets anyone with an order id cancel a pending order.
- The shop configuration has a `config_version` that is not checked on save, so concurrent edits overwrite each other.
- Stripe keys cannot be changed through the API.
- Presigned uploads have no file size condition.
- Images are stored and served as uploaded; no thumbnails (NFR-16).
