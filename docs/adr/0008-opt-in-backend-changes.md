# 0008. Backend changes are opt-in and default-off

- Status: Accepted
- Date: 2026-12-07

## Context

The Community Edition uses the same backend as hosted multi-shop ShopVirge. Changes made for CE must not change the hosted product (NFR-13).

## Decision

- New behaviour is behind settings that are **unset by default** (`SINGLE_SHOP_ID`, `S3_ENDPOINT_URL`, `S3_PUBLIC_ENDPOINT_URL`).
- Other changes must be **additive**: a new public route, new optional query parameters, a script.
- Every change comes with tests for both modes, and the full backend test suite must pass.
- The API version is bumped (0.10.0) and the client is regenerated.

## Consequences

- Hosted ShopVirge can deploy the backend without configuration changes.
- Some CE wishes wait for a proper backend change instead of a quick fix, for example a Stripe webhook or an API for Stripe keys ([backend-changes.md](../architecture/backend-changes.md)).
- The public categories route is always on; it exposes the same kind of data as the existing public product routes.
