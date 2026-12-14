# Cart, orders and payments

The customer fills a cart in the browser, places an order and pays with **Stripe**, using the shop's own Stripe account. The flow follows the original ShopVirge storefront (shop-poc), moved to Server Actions so that prices and stock are always checked on the server.

## Flow

```mermaid
sequenceDiagram
    participant C as Customer (browser)
    participant S as Storefront (server actions)
    participant B as Backend
    participant P as Stripe
    C->>S: priceCartAction(lines)
    S->>B: cart products + quote
    S-->>C: current prices, stock, shipping, removed items
    C->>S: placeOrderAction(lines, email, notes, terms)
    S->>B: products again, then create order
    S-->>C: orderId → /checkout/{orderId}
    C->>S: startPaymentAction(orderId)
    S->>B: stock check, create PaymentIntent (shop's secret key)
    S-->>C: client secret
    C->>P: confirmPayment (Stripe Elements, shop's publishable key)
    P-->>C: redirect /order/{orderId}?payment_intent=…&payment_intent_client_secret=…
    C->>S: order page
    S->>P: read PaymentIntent status
    S->>B: PATCH order status complete / cancelled
    B->>P: verify payment before completing
    B-->>S: order (stock deducted, confirmation mail sent)
```

| Step                                                                                                                                                                                                              | Code                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Cart in the browser: product ids, quantities, price plan                                                                                                                                                          | `src/stores/cart.ts` (Zustand, `localStorage`)                                          |
| Price the cart: current prices and stock from the backend, a quote including shipping. If the quote fails, the client shows its own estimate (`packages/core/src/shipping.ts`) and the order step validates again | `priceCartAction` in `src/lib/actions.ts`, `priceCart` in `packages/core/src/cart.ts`   |
| Order form: e-mail, notes, accept terms, validated with the shared zod schema (SF-20)                                                                                                                             | `src/components/cart/cart-view.tsx`, `checkoutSchema` in `packages/core/src/schemas.ts` |
| Create the order: products are priced again on the server; unknown products, sold-out items and mixed one-time/recurring plans are refused                                                                        | `placeOrderAction`                                                                      |
| Start payment: stock check, then a PaymentIntent from the backend                                                                                                                                                 | `startPaymentAction`                                                                    |
| Pay: Stripe Elements with the shop's publishable key                                                                                                                                                              | `src/components/checkout/payment-form.tsx`                                              |
| Result: verify the PaymentIntent, set the order status, clear the cart on success                                                                                                                                 | `src/app/[locale]/order/[orderId]/page.tsx`, `settlePayment` in `src/lib/payments.ts`   |

Cancelling on the payment page sets a **pending** order to `cancelled` and returns to the cart.

When Stripe refuses a payment straight away, without a redirect, the payment form decides:

- **Retryable** (`validation_error`, `api_connection_error`, `rate_limit_error`): the error is shown, the order stays pending and the customer can pay again.
- **Terminal** (a declined card and any other error): the form opens the order page with the PaymentIntent from the error, as a redirect from Stripe would. `settlePayment` verifies it and cancels the order, so it does not stay pending when the customer leaves. Without a PaymentIntent the form cancels the order itself. The cart is kept, so _Return to cart_ lets the customer order again.

## Who decides that an order is paid

1. Stripe redirects back with the PaymentIntent id and client secret.
2. `settlePayment` reads the PaymentIntent from Stripe with the shop's **publishable** key and that client secret, so the storefront needs no Stripe secret key.
3. Depending on the result it asks the backend to set the order to `complete` (succeeded) or `cancelled` (failed). `processing` leaves the order pending.
4. The backend **verifies the PaymentIntent with Stripe itself** before it accepts `complete`. Completing deducts stock (when stock is enabled) and sends the order confirmation. A double submit is harmless: the backend locks the order and ignores a status it already has.

## Stripe keys

The keys belong to the shop and are stored on the shop in the backend: the publishable key is part of the public shop configuration, and the secret key is only used by the backend. The back-office shows whether Stripe is connected but cannot change the keys, because the backend has no route for that. For the docker compose demo, set `STRIPE_PUBLISHABLE_KEY` and `STRIPE_SECRET_KEY` (test keys) in `.env` before the demo shop is first seeded.

Without keys the shop still works up to the payment step; starting a payment then shows a "payments are not configured" message.

## Known limitations

- **No Stripe webhook.** The order is settled when the customer returns from Stripe. If the customer pays but never returns (closed tab, lost connection), the order stays `pending` while Stripe has the payment, and someone has to complete it by hand in the back-office. A webhook in the backend would fix this.
- **Cancelling needs only the order id.** The public order route lets anyone who knows an order's id cancel it while it is pending. Order ids are random UUIDs and paid orders cannot be cancelled this way, but a backend change could tighten it (for example a signed token per order).
- **Recurring plans.** Products can have monthly/yearly prices and the cart supports them, but a cart cannot mix one-time and recurring plans. Paying a recurring plan end to end is not tested in the Community Edition yet.
- **End-to-end test with Stripe test keys** (NFR-10): `checkout.spec.ts` covers a retryable and a declined payment, but only runs when the stack has Stripe test keys (repository secrets `STRIPE_TEST_PUBLISHABLE_KEY` and `STRIPE_TEST_SECRET_KEY` in CI); otherwise those tests are skipped. A successful payment is not automated yet.
