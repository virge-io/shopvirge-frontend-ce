# Storefront

`apps/storefront`: Next.js App Router, React Server Components, Tailwind v4 with shadcn/ui, next-intl, nuqs, and Zustand for the cart.

## Routes

Every page lives under a locale prefix. Which locales exist depends on the shop's configured content languages ([i18n.md](i18n.md)).

| Route                                                  | Page                                                                                       | Rendering                              |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------ | -------------------------------------- |
| `/`                                                    | Redirects (307, relative `Location`) to the best matching locale for `Accept-Language`     | Dynamic                                |
| `/{locale}`                                            | Home: banner, categories, featured and new products (the shop's toggles decide what shows) | ISR                                    |
| `/{locale}/products`                                   | Catalogue with search, filters, sorting and pagination                                     | Dynamic (`force-dynamic`), cached data |
| `/{locale}/c/{slug}`                                   | Category page with the same filters                                                        | ISR                                    |
| `/{locale}/p/{handle}/{slug}`                          | Product page with gallery, price, stock, share buttons                                     | ISR                                    |
| `/{locale}/p/{handle}/{slug}/opengraph-image`          | Generated 1200×630 social preview                                                          | ISR                                    |
| `/{locale}/info/{about\|terms\|privacy\|returns}`      | Texts from the shop configuration (Markdown)                                               | ISR                                    |
| `/{locale}/cart`                                       | Cart and order form                                                                        | Dynamic, `noindex`                     |
| `/{locale}/checkout/{orderId}`                         | Stripe payment                                                                             | Dynamic, `noindex`                     |
| `/{locale}/order/{orderId}`                            | Payment result                                                                             | Dynamic, `noindex`                     |
| `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest` | Generated from shop data                                                                   | ISR                                    |
| `POST /api/revalidate`                                 | On-demand revalidation, protected by a shared secret ([caching.md](caching.md))            | Dynamic                                |

All links are built with the typed URL builders in `src/lib/routes.ts`, so URL changes stay in one place.

**Product handle.** The handle in a product URL is the SKU, or else the short id. When the shop toggle `force_unique_product_names` is on, the slugified name is used instead. The slug after it is cosmetic: a wrong or old slug redirects (308) to the canonical URL. A product handle or category slug from another language (for example after the language switch) is matched by id and also redirects (308) to the URL of the current language. Unknown products and categories return a real 404.

## Data

Pages read data through the cached loaders in `src/lib/shop.ts` (`getSettings`, `getCategories`, `getCatalog`, `getFacets`). Those wrap `createStorefrontApi` from `packages/core` in `unstable_cache` with cache tags ([caching.md](caching.md)). The storefront only calls **public** backend routes and needs no credentials.

The catalogue for a language slot is loaded once (all products of the shop) and cached. Filtering, sorting and pagination happen in `packages/core/src/catalog.ts`:

- search (`q`), weighted: name, category, tags, short description, description
- category, tags (by slug), attribute values; several tags or values combine with AND
- sorting: `relevance`, `name-asc`, `name-desc`, `price-asc`, `price-desc`, `newest`
- 24 products per page

This keeps the backend load flat and the filter logic unit-tested. It assumes a catalogue of hundreds to a few thousand products, which fits a single shop.

**URL state (SF-29).** Filters, sorting, search and page are query parameters handled by nuqs. Any view can be shared or bookmarked, and crawlers see real links.

## SEO and social sharing

| Requirement                         | Implementation                                                                                                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Metadata and canonical URLs (SF-24) | `generateMetadata` on every page via `pageMetadata()` in `src/lib/seo.ts`: title, description, canonical, OpenGraph (with `og:locale` and alternates), Twitter card |
| Localized URLs and hreflang (SF-27) | `alternates()` in `src/lib/seo.ts`: one `hreflang` link per enabled language, plus `x-default`                                                                      |
| Structured data (SF-25)             | `src/components/json-ld.tsx`: `Organization`, `WebSite` with `SearchAction`, `Product` with `Offer` and `Brand`, `BreadcrumbList`                                   |
| Sitemap and robots (SF-26)          | `src/app/sitemap.ts` lists all public pages in all languages with alternates; `robots.ts` disallows cart, checkout, order and `/api/`                               |
| Social previews (SF-28)             | Per-product `opengraph-image.tsx` rendered with `next/og`. The product image is fetched on the server through `IMAGE_INTERNAL_BASE_URL` and inlined                 |
| Sharing (SF-28)                     | `share-buttons.tsx`: Web Share API where available, otherwise copy-link and social links                                                                            |

`SITE_URL` must be the public URL of the shop, because all absolute URLs (canonical, sitemap, OpenGraph) are built from it.

## Cart

`src/stores/cart.ts` is a Zustand store persisted in `localStorage` (`shopvirge-cart`), so the cart survives navigation and visits (SF-18). It stores only product ids, quantities and price plans. Prices, names and stock always come from the server when the cart is shown or an order is placed ([checkout.md](checkout.md)).

## States

- Loading: `products/loading.tsx` while the catalogue page streams. It is deliberately not at the locale root: a root `loading.tsx` would turn redirects and 404s into soft 200 responses.
- Errors: `[locale]/error.tsx` (with retry) and `not-found.tsx`.
- Empty states: an empty cart, no search results and empty categories show an explanation and a way forward.

## Theming

The look comes from CSS variables in `packages/ui`, a preset chosen with `THEME`, and `src/theme/theme.css` for the customer's own overrides. Logo, name, banner and texts come from the shop configuration. See the [theming guide](../guides/theming.md).
