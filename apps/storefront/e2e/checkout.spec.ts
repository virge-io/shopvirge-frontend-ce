import { expect, type Page, test } from '@playwright/test';

const PRODUCT = '/en/p/AP-SHELL/storm-shell-jacket';

async function addToCart(page: Page, quantity = 1) {
  await page.goto(PRODUCT);
  for (let i = 1; i < quantity; i++) await page.getByRole('button', { name: '+' }).click();
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByText('Added to your cart')).toBeVisible();
}

test('empty cart', async ({ page }) => {
  await page.goto('/en/cart');
  await expect(page.getByText('Your cart is empty')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('cart persists, changes quantity and removes lines', async ({ page }) => {
  await addToCart(page, 2);
  await page.goto('/en/cart');
  const line = page.getByRole('listitem').filter({ hasText: /storm shell jacket/i });
  await expect(line.getByLabel('Quantity')).toHaveText('2');

  await page.reload();
  await expect(line.getByLabel('Quantity')).toHaveText('2');

  await line.getByRole('button', { name: '−' }).click();
  await expect(line.getByLabel('Quantity')).toHaveText('1');

  await line.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Your cart is empty')).toBeVisible();
});

test('order form validates, then creates the order and opens payment', async ({ page }) => {
  await addToCart(page);
  await page.goto('/en/cart');
  const submit = page.getByRole('button', { name: 'Continue to payment' });
  await expect(submit).toBeEnabled();

  await submit.click();
  await expect(page.getByLabel('Email address')).toHaveAttribute('aria-invalid', 'true');

  await page.getByLabel('Email address').fill('e2e@example.com');
  await page.getByRole('checkbox', { name: /terms and conditions/i }).click();
  await submit.click();

  await expect(page).toHaveURL(/\/en\/checkout\/[0-9a-f-]{36}/, { timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'Payment' })).toBeVisible();
  // Without Stripe keys the shop says so; with keys the Stripe form loads.
  await expect(
    page
      .getByText('Online payments are not configured for this shop yet.')
      .or(page.getByRole('button', { name: /^Pay / })),
  ).toBeVisible({ timeout: 20_000 });
});

/** Places an order for one jacket and opens its payment page. */
async function openPayment(page: Page) {
  await addToCart(page);
  await page.goto('/en/cart');
  await page.getByLabel('Email address').fill('e2e@example.com');
  await page.getByRole('checkbox', { name: /terms and conditions/i }).click();
  await page.getByRole('button', { name: 'Continue to payment' }).click();
  await expect(page).toHaveURL(/\/en\/checkout\/[0-9a-f-]{36}/, { timeout: 20_000 });
  const pay = page.getByRole('button', { name: /^Pay / });
  const notConfigured = page.getByText('Online payments are not configured for this shop yet.');
  await expect(pay.or(notConfigured)).toBeVisible({ timeout: 20_000 });
  test.skip(await notConfigured.isVisible(), 'Needs Stripe test keys (STRIPE_PUBLISHABLE_KEY)');
  return { pay, stripe: page.frameLocator('iframe[title="Secure payment input frame"]').first() };
}

test.describe('Stripe test mode (SF-12)', () => {
  test('an incomplete card is retryable and keeps the order open', async ({ page }) => {
    const { pay, stripe } = await openPayment(page);
    const checkoutUrl = page.url();
    await pay.click();
    await expect(stripe.getByText(/incomplete/i).first()).toBeVisible({ timeout: 15_000 });
    await expect(pay).toBeEnabled();
    expect(page.url()).toBe(checkoutUrl);
  });

  test('a declined card cancels the order', async ({ page }) => {
    const { pay, stripe } = await openPayment(page);
    const orderId = page.url().match(/checkout\/([0-9a-f-]{36})/)![1];
    await stripe.getByPlaceholder('1234 1234 1234 1234').fill('4000000000000002');
    await stripe.getByPlaceholder('MM / YY').fill('12 / 34');
    await stripe.getByPlaceholder('CVC').fill('123');
    const zip = stripe.getByLabel(/ZIP|Postal/i);
    if (await zip.isVisible()) await zip.fill('10001');
    await pay.click();

    await expect(page).toHaveURL(new RegExp(`/en/order/${orderId}`), { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Payment not completed' })).toBeVisible();
    // Without the Stripe query the page reads the stored status: the order is cancelled.
    await page.goto(`/en/order/${orderId}`);
    await expect(page.getByRole('heading', { name: 'Payment not completed' })).toBeVisible();
  });
});
