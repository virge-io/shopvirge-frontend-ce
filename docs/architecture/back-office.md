# Back-office

`apps/admin`: a Next.js App Router app for shop managers. Pages are server-rendered shells around client components that load data with TanStack Query through the backend proxy. Login, sessions and the proxy are described in [auth.md](auth.md).

The back-office manages **one** shop (`SHOPVIRGE_SHOP_ID`). There is no shop switcher ([ADR 0001](../adr/0001-monorepo-with-two-apps.md); multi-shop is BF-28, _won't have_).

## Pages

| Page           | Route                             | What you can do                                                                                                                                                                                            | Requirements            |
| -------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| Dashboard      | `/`                               | Counts, launch checklist, recent orders, recent activity                                                                                                                                                   | BF-10                   |
| Products       | `/products`                       | Table with search, ID/SKU, category, tax category, price range and modification date filters; sortable columns, column visibility, pagination                                                              | BF-02, BF-03, BF-05..07 |
| Product editor | `/products/new`, `/products/{id}` | Texts per language, images (6), prices entered with or without VAT, subscription prices, discount with dates, stock, flags, category, tags, attribute values; change history with diff and restore; delete | BF-14..17, BF-27, BF-31 |
| Categories     | `/categories`                     | Create, edit (texts, colour, image), reorder, delete (optionally detaching products); change history with diff and restore                                                                                 | BF-30                   |
| Tags           | `/tags`                           | Create, edit, delete; change history with diff and restore                                                                                                                                                 | BF-30                   |
| Attributes     | `/attributes`                     | Attributes with unit, and their options; change history with diff and restore                                                                                                                              | BF-11, BF-23            |
| Orders         | `/orders`                         | Filter by status, search by number or e-mail, date range                                                                                                                                                   | BF-08, BF-19            |
| Order          | `/orders/{id}`                    | Lines, totals, customer, notes; change the status (complete or cancel). Orders cannot be deleted, so the order and payment records stay complete                                                           | BF-18, BF-20            |
| Settings       | `/settings`                       | Shop name, logo, banner, languages, legal texts per language, contact and social links, storefront toggles, shipping, analytics; Stripe status                                                             | BF-09, BF-13, BF-21     |
| Activity       | `/activity`                       | Every change to products, categories, tags and attributes, with diffs                                                                                                                                      | BF-27                   |
| Trash          | `/trash`                          | Restore deleted products, categories, tags and attributes                                                                                                                                                  | BF-27                   |
| API keys       | `/api-keys`                       | Create a key (the secret is shown once), revoke                                                                                                                                                            | BF-29                   |
| Account        | `/account`                        | Profile, interface language, theme, sign out                                                                                                                                                               | BF-12, BF-13            |

The settings page has anchors per section (`#texts`, `#payments`, `#analytics`, …); the checklist links to them.

## Structure

```text
apps/admin/src/
├── app/
│   ├── (app)/…            pages behind login; layout.tsx checks the session and access
│   ├── login/              sign-in page
│   ├── auth/[...nextauth]/ Auth.js routes (basePath /auth)
│   └── api/backend/[...path]/  backend proxy
├── components/
│   ├── common/             DataTable, page header, loading/error/empty states, confirm dialog
│   ├── form/               form fields (translations, prices, images), form dialog
│   ├── revisions/          history list and diff dialog, shared by all entities
│   └── <feature>/          products, categories, tags, attributes, orders, settings, …
├── hooks/                  queries.ts (all data access), use-format.ts, use-unsaved-changes.ts
└── lib/                    env, access rules, proxy policy, revalidation mapping, admin context
```

## Data layer

- `src/lib/admin-context.tsx` provides the shop id, the storefront URL, an image URL helper and `api`: `createAdminApi()` from `packages/core`, pointed at `/api/backend`.
- `src/hooks/queries.ts` holds all queries (`useProducts`, `useOrder`, `useShopConfig`, …) with their query keys (`qk`), and `useAdminMutation`, which runs a mutation, invalidates the affected queries and shows a success or error toast (BF-24).
- Defaults: data is fresh for 30 seconds; requests that fail with a 4xx are not retried; a 401 sends the user to log in again.
- Loading shows skeleton rows, failures show an error with _try again_, and empty lists explain what to do (BF-25).

## Forms

Forms use react-hook-form with the zod schemas from `@shopvirge-ce/core/schemas` (`productFormSchema`, `shopConfigSchema`, …), the same validation the tests use.

- **Translations:** one tab per enabled shop language. Empty extra languages are not sent, so the shop falls back to the main language.
- **Prices:** stored excluding VAT, as the backend does. A switch lets you enter prices including VAT; the field converts with the VAT rate of the chosen tax category and shows the other amount below it.
- **Images:** uploaded straight from the browser to S3 with a presigned POST ([storage-and-images.md](storage-and-images.md)). Product images are compacted to the front on save.
- **Settings:** the form edits only known fields and starts from the stored document, so fields it does not know (for example from a newer backend) are kept. The backend does not detect concurrent edits: it stores `config_version` but does not check it, so the last save wins.
  - The backend answers 409 when you switch on _unique product names_ while two products share a name. The settings page shows which name is duplicated and links to those products (`duplicateProductName()` in `settings-mapping.ts`).
- **Unsaved changes:** the browser warns before you leave a page with unsaved changes.

Mapping between API types and form values is in pure, unit-tested modules: `products/product-form-mapping.ts` and `settings/settings-mapping.ts`.

## Tables

`components/common/data-table.tsx` wraps **TanStack Table v9**: sorting, column visibility, pagination (10/25/50/100 rows) and an optional row click. Column labels for the visibility menu come from `meta.label`. Product search, category and tax category go to the backend's generic `filter` parameter; ID/SKU, price range and modification date are filtered in the browser on the loaded list (the backend's new `price_min`/`price_max`/`modified_from`/`modified_to` parameters are not used yet). Sorting and paging happen in the browser.

## Revisions

The backend keeps a revision for every change to products, categories, tags and attributes. The back-office shows them per entity (history card in the editor) and for the whole shop (`/activity`).

- **Diff:** a revision is compared with the one before it using `diffSnapshots()` from `packages/core`.
- **Restore:** a revision becomes the current state. The restore itself is recorded as a new revision, so it can be undone. The backend reports skipped fields and missing references; the back-office shows them as a warning.
- **Trash:** deleted items can be restored from `/trash`.

## After a change

The proxy tells the storefront which cache tags to refresh, so changes show in the shop within seconds ([caching.md](caching.md)).
