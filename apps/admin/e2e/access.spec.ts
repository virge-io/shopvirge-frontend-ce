import { expect, test } from '@playwright/test';

const SHOP_ID = process.env.E2E_SHOP_ID ?? '51799a20-6a7c-4867-9545-fed56051a203';

test('pages require a session and keep the target', async ({ page }) => {
  await page.goto('/products?q=jacket');
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fproducts%3Fq%3Djacket/);
  // With Cognito configured the button signs in; without it the page explains what is missing.
  const signIn = page.getByRole('button', { name: 'Sign in' });
  await expect(signIn).toBeVisible();
  if (await signIn.isDisabled()) {
    await expect(page.getByText('Sign-in is not configured yet')).toBeVisible();
  }
});

test('expired session shows a message instead of looping', async ({ page }) => {
  await page.goto('/login?expired=1');
  await expect(page.getByText('Your session has expired. Please sign in again.')).toBeVisible();
});

test('session endpoint never exposes tokens', async ({ request }) => {
  const res = await request.get('/auth/session');
  expect(res.status()).toBe(200);
  expect(await res.text()).not.toMatch(/accessToken|refreshToken|idToken/);
});

test.describe('backend proxy', () => {
  test('refuses requests without a session', async ({ request }) => {
    const res = await request.get(`/api/backend/shops/${SHOP_ID}/products`);
    expect(res.status()).toBe(401);
  });

  test('refuses other shops', async ({ request }) => {
    const res = await request.get(
      '/api/backend/shops/00000000-0000-0000-0000-000000000000/products',
    );
    expect(res.status()).toBe(403);
  });

  test('refuses cross-site mutations', async ({ request }) => {
    const res = await request.post(`/api/backend/shops/${SHOP_ID}/tags/`, {
      headers: { origin: 'https://evil.example' },
      data: {},
    });
    expect(res.status()).toBe(403);
  });
});
