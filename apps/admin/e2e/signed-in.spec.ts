import { existsSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { STORAGE_STATE } from '../playwright.config';

test.skip(!existsSync(STORAGE_STATE), 'No saved session: run `pnpm e2e:login` first.');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  test.skip(page.url().includes('/login'), 'The saved session has expired: run `pnpm e2e:login`.');
});

test('every page loads without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const [path, heading] of [
    ['/', 'Dashboard'],
    ['/products', 'Products'],
    ['/categories', 'Categories'],
    ['/tags', 'Tags'],
    ['/attributes', 'Attributes'],
    ['/orders', 'Orders'],
    ['/settings', 'Settings'],
    ['/activity', 'Activity'],
    ['/trash', 'Trash'],
    ['/api-keys', 'API keys'],
    ['/account', 'Account'],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('product list filters by SKU and opens the editor', async ({ page }) => {
  await page.goto('/products');
  await page.getByRole('textbox', { name: 'ID or SKU' }).fill('AP-SHELL');
  const rows = page.getByRole('row').filter({ hasText: /storm shell jacket/i });
  await expect(rows).toHaveCount(1);
  await rows.getByRole('link').first().click();
  await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/storm shell jacket/i);
});

test('create and delete a tag', async ({ page }) => {
  const name = `e2e tag ${Date.now().toString(36)}`;
  await page.goto('/tags');
  await page.getByRole('button', { name: 'New tag' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name').first().fill(name);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Changes saved')).toBeVisible();

  const row = page.getByRole('row').filter({ hasText: name });
  await expect(row).toHaveCount(1);
  await row.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Tag moved to the trash')).toBeVisible();
  await expect(row).toHaveCount(0);
});

test('interface language switch', async ({ page }) => {
  await page.goto('/account');
  await page.getByRole('button', { name: 'Language' }).click();
  await page.getByRole('menuitem', { name: 'Nederlands' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
  await page.getByRole('button', { name: 'Taal' }).click();
  await page.getByRole('menuitem', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('create, edit, restore and delete a product', async ({ page }) => {
  const name = `e2e product ${Date.now().toString(36)}`;
  const heading = page.getByRole('heading', { level: 1 });

  // Create
  await page.goto('/products/new');
  await page.getByLabel('Name').first().fill(name);
  await page.getByLabel('Price', { exact: true }).fill('12.50');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}$/, { timeout: 15_000 });
  await expect(heading).toHaveText(name);

  // Edit
  await page.getByLabel('Name').first().fill(`${name} edited`);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Changes saved')).toBeVisible();
  await page.reload();
  await expect(heading).toHaveText(`${name} edited`);

  // Restore the first version (BF-27): the oldest revision is listed last.
  await page.getByRole('button', { name: 'Restore' }).last().click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Restore' }).click();
  await expect(page.getByText(/^Restored/)).toBeVisible();
  await page.reload();
  await expect(heading).toHaveText(name);

  // Delete
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Product moved to the trash')).toBeVisible();
  await expect(page).toHaveURL(/\/products$/);
});

test('create a category, see its history and delete it', async ({ page }) => {
  const name = `e2e category ${Date.now().toString(36)}`;
  await page.goto('/categories');
  await page.getByRole('button', { name: 'New category' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name').first().fill(name);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();

  const row = page.getByRole('row').filter({ hasText: name });
  await expect(row).toHaveCount(1);

  await row.getByRole('button', { name: `History of ${name}` }).click();
  const history = page.getByRole('dialog', { name: `History of ${name}` });
  await expect(history.getByText('#1')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(history).toBeHidden();

  await row.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Category moved to the trash')).toBeVisible();
  await expect(row).toHaveCount(0);
});
