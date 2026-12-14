# Caching and on-demand revalidation

The storefront serves pages from cache and refreshes them in two ways: **after a time limit**, and **on demand** when the back-office changes something (BF-32). See [ADR 0006](../adr/0006-storefront-caching.md).

## Cached data

All backend reads in the storefront go through `apps/storefront/src/lib/shop.ts`. Each loader is wrapped twice:

- React `cache()`, so one request asks for the same data only once;
- Next.js `unstable_cache` with **cache tags** and `revalidate: REVALIDATE_SECONDS` (default 300), so the data is shared across requests and visitors.

| Loader                  | Backend data                                                                                               | Cache key                    | Tags                    |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------- | ----------------------- |
| `getSettings()`         | Shop configuration: name, logo, banners, languages, texts, toggles, shipping, Stripe publishable key       | `settings`                   | `settings`              |
| `getCategories(slot)`   | Categories of one language slot                                                                            | `categories`, slot           | `categories`, `catalog` |
| `getCatalog(slot)`      | All products of one language slot, with tags and attribute values (handles follow the unique-names toggle) | `catalog`, slot, handle mode | `catalog`, `settings`   |
| `getFacets(categoryId)` | Attribute filters of a category                                                                            | `facets`, category           | `catalog`               |

The tag names are defined once in `src/lib/cache-tags.ts`.

Pages are generated on their first request and then cached (ISR). At build time no backend is needed: `staticLocales()` returns no locales during `next build`, so a Docker image can be built without a running backend. The catalogue page (`/products`) renders per request, because its output depends on the query string, but it reads the same cached catalogue.

Not cached: cart pricing, order creation and payment. They always call the backend ([checkout.md](checkout.md)).

## On-demand revalidation

```mermaid
sequenceDiagram
    participant U as Shop manager
    participant A as Back-office proxy
    participant B as Backend
    participant S as Storefront
    U->>A: PUT /api/backend/shops/{id}/products/{pid}
    A->>B: forward with token
    B-->>A: 200
    A->>S: POST /api/revalidate {"tags":["catalog","categories"]}
    S->>S: revalidateTag() for each tag
    A-->>U: 200
```

1. After a **successful** mutating request, the back-office proxy maps the method and path to cache tags (`tagsForMutation()` in `apps/admin/src/lib/revalidate.ts`).
2. It posts them to the storefront's `POST /api/revalidate` with `Authorization: Bearer <REVALIDATE_SECRET>`. It uses `STOREFRONT_INTERNAL_URL` when set (in docker compose: `http://storefront:3001`), otherwise `STOREFRONT_URL`.
3. The storefront checks the secret (constant-time comparison) and calls `revalidateTag(tag, 'max')` for each known tag. Cached data with those tags is marked stale: the next visitor still gets the cached page while it is regenerated in the background, and the visits after that see the change.

| Back-office change                                       | Tags                    |
| -------------------------------------------------------- | ----------------------- |
| Shop configuration (`/shops/config/{id}`)                | `settings`              |
| Categories (`/shops/{id}/categories…`)                   | `categories`, `catalog` |
| Products, tags, attributes, prices and other shop routes | `catalog`, `categories` |
| Order status (`/orders…`): stock can change              | `catalog`               |
| API keys, image uploads                                  | none                    |
| Any GET                                                  | none                    |

The call has a 3-second timeout. A failure is logged and never fails the user's change: the storefront then catches up after `REVALIDATE_SECONDS` at the latest.

`POST /api/revalidate` with no `tags` in the body revalidates everything. That is useful after changing data outside the back-office, for example directly through the API:

```sh
curl -X POST http://localhost:3001/api/revalidate \
  -H "Authorization: Bearer $REVALIDATE_SECRET" \
  -H "Content-Type: application/json" -d '{}'
```

## Back-office

The back-office does not cache on the server. In the browser, TanStack Query caches responses for 30 seconds and refetches them when they are stale. Every mutation invalidates the queries it affects, using the query keys in `apps/admin/src/hooks/queries.ts`.

## Configuration

| Variable                  | App                                        | Default                                        |
| ------------------------- | ------------------------------------------ | ---------------------------------------------- |
| `REVALIDATE_SECONDS`      | storefront                                 | `300`                                          |
| `REVALIDATE_SECRET`       | storefront and back-office (must be equal) | none; on-demand revalidation is off without it |
| `STOREFRONT_INTERNAL_URL` | back-office                                | `STOREFRONT_URL`                               |

## Keeping it consistent

When you add storefront data that the back-office can change, give its loader a tag and add the mapping to `tagsForMutation()`. The tag list exists in two places on purpose (`apps/storefront/src/lib/cache-tags.ts` and `apps/admin/src/lib/revalidate.ts`), because the apps share no runtime code. Change both and this page together.
