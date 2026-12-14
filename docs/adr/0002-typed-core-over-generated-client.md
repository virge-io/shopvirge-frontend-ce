# 0002. A typed core package over the generated API client

- Status: Accepted
- Date: 2026-12-07

## Context

`@shopvirge/shopvirge-client` is generated from the backend's OpenAPI spec. Its types mirror the backend closely: snake_case fields, loosely typed images (`string | object | null`), translations flattened into `main_name`/`alt1_name`/…, function names derived from operation ids, and a shop id argument on every call. Using it directly in components would spread those details over both apps.

## Decision

`packages/core` is the only code that imports the generated client. It provides:

- domain types (`Product`, `Category`, `Order`, `Translations`, `ShopSettings`, …);
- mappers between DTOs and domain types, with the language-slot mapping in one place;
- two facades, `createStorefrontApi` (public routes) and `createAdminApi` (authenticated routes), that hide operation names and the shop id;
- pure logic: money and VAT, cart pricing, catalogue filtering, shipping estimate, launch checklist, revision diff, zod schemas.

`core` has no React dependency and is unit-tested with Vitest.

## Consequences

- A backend change touches the regenerated client and `core`; the apps change only when the domain changes.
- Mapping costs some code, and new backend fields are invisible to the apps until `core` maps them.
- The same validation runs in the storefront, the back-office and the tests.
