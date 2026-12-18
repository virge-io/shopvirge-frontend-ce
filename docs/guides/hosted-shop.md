# Your own storefront for a hosted ShopVirge shop

Your shop runs on hosted ShopVirge, and you want a storefront that looks and works the way you want. This guide gets the Community Edition storefront running against **your own shop** in a few minutes, shows where to make changes, and how to put the result online.

You do not need Docker, a database or a backend of your own. You keep managing products, categories, texts and orders in the ShopVirge editor, exactly as you do now; you only change the storefront.

```mermaid
flowchart LR
    E[ShopVirge editor<br/>you manage the shop] --> API[(Hosted ShopVirge<br/>API)]
    API --> S[Your storefront<br/>this repository]
    IMG[Image service<br/>ShopVirge] --> S
    S --> V[Visitors]
    S -. payment .-> P[Stripe<br/>your shop's account]
```

| Stays with hosted ShopVirge                          | Yours to change                                   |
| ---------------------------------------------------- | ------------------------------------------------- |
| Products, categories, prices, stock, orders          | Look and feel: colours, fonts, corner radius      |
| Shop texts, languages, logo, banner, contact details | Layout of pages and components                    |
| Images and resizing                                  | Interface texts (button labels, headings, errors) |
| Stripe account, order confirmations                  | Hosting and domain of the storefront              |

## Status

The storefront needs **API version 0.10.0** or newer: it loads the category menu from a public route, `GET /shops/{shop_id}/catalog/categories`, that older versions do not have.

As of December 2026, the hosted API runs **0.9.2**, so the catalogue does not load against a hosted shop yet. The route is part of the backend's [Community Edition changes](../architecture/backend-changes.md). `pnpm check:shop` (step 3 below) tells you whether your backend has it.

## Before you start

- **Node.js 22** or newer, and **pnpm** through corepack: `corepack enable`
- **git**
- **Your connection details**, which you get from us:
  - your shop ID, a UUID such as `51799a20-6a7c-4867-9545-fed56051a203` (the editor does not show it yet)
  - the API address (`SHOPVIRGE_API_URL`)
  - the image address and bucket (`IMAGE_BASE_URL`, `IMAGE_BUCKET`)

> [!WARNING]
> Your local storefront talks to your **real** shop. An order you place while testing is a real order: it shows up in the editor and uses your stock. If your shop has live Stripe keys, a payment is a real payment. Test the checkout with a test shop with Stripe **test** keys, or stop at the payment page.

## Quick start

1. **Get the code and install**

   ```sh
   git clone https://github.com/virge-io/shopvirge-frontend-example.git my-shop
   cd my-shop
   corepack enable
   pnpm install
   ```

2. **Point the storefront at your shop**

   ```sh
   cp apps/storefront/.env.hosted.example apps/storefront/.env.local
   ```

   Open `apps/storefront/.env.local` and fill in the connection details you got from us: `SHOPVIRGE_API_URL`, `SHOPVIRGE_SHOP_ID`, `IMAGE_BASE_URL` and `IMAGE_BUCKET`. The other values are already right for hosted ShopVirge.

3. **Check the connection**

   ```sh
   pnpm check:shop
   ```

   It reads your settings, calls the backend (read-only) and tells you what is missing:

   ```text
     ✓ backend reachable, API version 0.10.0
     ✓ shop found: "My Shop"
     ! Stripe connected (LIVE mode): payments made from this storefront are real
     ✓ 42 products
     ✓ 5 categories

   Ready. Start the storefront with `pnpm dev:storefront`.
   ```

4. **Start the storefront**

   ```sh
   pnpm dev:storefront
   ```

   Open http://localhost:3001. Code changes appear as soon as you save.

## Where to change what

| I want to change…                                  | Where                                                                                        |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Colours, fonts, corner radius                      | `apps/storefront/src/theme/theme.css` ([theming guide](theming.md))                          |
| Start from a ready-made look                       | `THEME=ocean`, `forest` or `sunset` in `.env.local`                                          |
| Header, footer, navigation                         | `apps/storefront/src/components/layout/`                                                     |
| Product cards, product page                        | `apps/storefront/src/components/product/`, `apps/storefront/src/components/catalog/`         |
| Home page                                          | `apps/storefront/src/app/[locale]/page.tsx`                                                  |
| Other pages: catalogue, category, cart, info pages | `apps/storefront/src/app/[locale]/` (`products/`, `c/`, `cart/`, `info/`)                    |
| Button labels, headings, error messages            | `packages/i18n/messages/storefront.en.json` and `storefront.nl.json` (add every key to both) |
| Shop name, logo, banner, texts, contact, languages | **Not in code**: the editor, under _Configuration_                                           |
| Which home page sections show (new, featured, …)   | **Not in code**: the toggles in the editor                                                   |

Use the theme tokens (`bg-primary`, `text-muted-foreground`, …) rather than fixed colours, so dark mode and presets keep working. The shared building blocks (buttons, cards, dialogs) are in `packages/ui`; prefer changing their look through the theme over editing them, so updates merge cleanly.

How the storefront is built, page by page: [architecture/storefront.md](../architecture/storefront.md).

## When do changes show up?

**Your code** reloads immediately in `pnpm dev:storefront`.

**Shop content** that you change in the editor is cached by the storefront for `REVALIDATE_SECONDS` (60 in the hosted template, 300 by default), so it can take up to that long. The hosted editor does not notify your storefront ([caching.md](../architecture/caching.md)). To see a change right away, set a `REVALIDATE_SECRET` and refresh the cache yourself:

```sh
curl -X POST http://localhost:3001/api/revalidate \
  -H "Authorization: Bearer $REVALIDATE_SECRET" \
  -H "Content-Type: application/json" -d '{}'
```

## Checkout and payments

Checkout uses your shop's own Stripe account: the storefront reads the publishable key from your shop, and the backend uses the secret key. You do not configure Stripe in the storefront. Orders and payments end up in your shop as they do now ([checkout.md](../architecture/checkout.md)).

## Putting it online

The storefront is a standard Next.js app. Every setting is read at runtime, so one build works for every environment ([configuration reference](configuration.md#storefront)).

**Docker**, on any server or container platform:

```sh
docker build -f docker/next.Dockerfile --build-arg APP=storefront -t my-storefront .
docker run -p 3001:3000 --env-file apps/storefront/.env.local my-storefront
```

For production, change these values compared to your local `.env.local`:

| Setting              | Production value                                                                     |
| -------------------- | ------------------------------------------------------------------------------------ |
| `SITE_URL`           | Your public HTTPS address, e.g. `https://shop.example.com` (canonical URLs, sitemap) |
| `REVALIDATE_SECONDS` | `300`, or lower if content changes must show sooner                                  |
| `REVALIDATE_SECRET`  | A long random value (`openssl rand -base64 32`), or empty to turn the endpoint off   |

## Staying up to date

Keep the original repository as a remote, and merge its updates into your copy:

```sh
git remote add upstream https://github.com/virge-io/shopvirge-frontend-example.git
git fetch upstream
git merge upstream/main
```

Merges stay easy when your own work is mostly in `theme.css`, in your own components, and in the message files. The more you edit shared code in `packages/`, the more conflicts you get.

## The back-office

This repository also contains a back-office (`apps/admin`). For a hosted shop you do not need it: keep using the ShopVirge editor. The back-office logs in through a Cognito user pool that the backend must trust, which only works with a backend of your own ([README](../../README.md#back-office-login)).

## Troubleshooting

| Symptom                                                   | Cause and fix                                                                                                 |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `pnpm check:shop`: no public category route               | The backend is older than 0.10.0; see [Status](#status)                                                       |
| `pnpm check:shop`: shop not found                         | Wrong `SHOPVIRGE_SHOP_ID`, or the API URL points at another backend                                           |
| `Missing required environment variable SHOPVIRGE_SHOP_ID` | There is no `apps/storefront/.env.local`; see step 2                                                          |
| Images do not load                                        | `IMAGE_MODE` must be `serverless-image-handler`, with the `IMAGE_BASE_URL` and `IMAGE_BUCKET` you got from us |
| A change in the editor does not show                      | The storefront cache; wait `REVALIDATE_SECONDS` or refresh it yourself ([above](#when-do-changes-show-up))    |
| Checkout says online payments are not configured          | Your shop has no Stripe keys yet; ask us to connect your Stripe account                                       |
| A text shows as its key instead of a sentence             | The key is missing from a message file; add it to both `storefront.en.json` and `storefront.nl.json`          |
| Port 3001 is in use                                       | Another app runs on it; stop it, or run `pnpm --filter @shopvirge-ce/storefront exec next dev --port 3002`    |
