import { expect, test } from '@playwright/test';

test('mobile navigation and no horizontal scroll', async ({ page }) => {
  for (const path of ['/en', '/en/products', '/en/p/AP-SHELL/storm-shell-jacket', '/en/cart']) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(0);
  }
  await page.goto('/en');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'Products' }).click();
  await expect(page).toHaveURL(/\/en\/products/);
});
