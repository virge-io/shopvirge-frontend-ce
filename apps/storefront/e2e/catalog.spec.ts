import { expect, test } from '@playwright/test';

test.describe('home and navigation', () => {
  test('root redirects to the visitor language', async ({ request }) => {
    const nl = await request.get('/', {
      headers: { 'accept-language': 'nl-NL,nl;q=0.9' },
      maxRedirects: 0,
    });
    expect(nl.status()).toBe(307);
    expect(nl.headers().location).toBe('/nl');
    const en = await request.get('/?utm=x', {
      headers: { 'accept-language': 'en' },
      maxRedirects: 0,
    });
    expect(en.headers().location).toBe('/en?utm=x');
  });

  test('home shows categories and products', async ({ page }) => {
    await page.goto('/en');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('link', { name: /apparel/i }).first()).toBeVisible();
    await expect(page.locator('a[href^="/en/p/"]').first()).toBeVisible();
  });

  test('language switch keeps the page', async ({ page }) => {
    await page.goto('/en/products');
    await page.getByRole('button', { name: 'Language' }).click();
    await page.getByRole('menuitem', { name: /nederlands/i }).click();
    await expect(page).toHaveURL(/\/nl\/products$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
  });

  test('language switch on a product opens the localized product URL', async ({ page }) => {
    await page.goto('/en/p/AP-SHELL/storm-shell-jacket');
    const nlHref = await page.locator('link[rel="alternate"][hreflang="nl"]').getAttribute('href');
    const nlPath = new URL(nlHref!).pathname;
    await page.getByRole('button', { name: 'Language' }).click();
    await page.getByRole('menuitem', { name: /nederlands/i }).click();
    // Handles can differ per language; the page maps the English handle to the Dutch URL.
    await expect(page).toHaveURL((url) => url.pathname === nlPath);
    await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});

test.describe('catalogue', () => {
  test('filters and sort live in the URL', async ({ page }) => {
    await page.goto('/en/products');
    await page.getByLabel('Apparel', { exact: true }).first().click();
    await expect(page).toHaveURL(/category=apparel/);
    await page.getByLabel('Eco', { exact: true }).first().click();
    await expect(page).toHaveURL(/tag=eco/);

    await page.getByRole('combobox', { name: 'Sort by' }).click();
    await page.getByRole('option', { name: 'Name (A–Z)' }).click();
    await expect(page).toHaveURL(/sort=name-asc/);

    const names = await page.locator('main a[href^="/en/p/"] h3').allTextContents();
    expect(names.length).toBeGreaterThan(0);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')));

    // The URL is shareable: loading it directly gives the same state.
    await page.goto(page.url());
    await expect(page.getByLabel('Apparel', { exact: true }).first()).toBeChecked();
  });

  test('search finds products', async ({ page }) => {
    await page.goto('/en');
    const search = page.getByRole('searchbox', { name: 'Search' }).first();
    await search.fill('jacket');
    await search.press('Enter');
    await expect(page).toHaveURL(/\/en\/products\?q=jacket/);
    await expect(page.getByRole('link', { name: /storm shell jacket/i }).first()).toBeVisible();
  });

  test('unknown search shows the empty state', async ({ page }) => {
    await page.goto('/en/products?q=zzzznotfound');
    await expect(page.getByText('No products found')).toBeVisible();
  });

  test('category page', async ({ page }) => {
    await page.goto('/en/c/backpacks');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('main a[href^="/en/p/"]').first()).toBeVisible();
  });
});

test.describe('product page and SEO', () => {
  test('product page has metadata and structured data', async ({ page }) => {
    await page.goto('/en/p/AP-SHELL/storm-shell-jacket');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/storm shell jacket/i);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      /\/en\/p\/AP-SHELL\/storm-shell-jacket$/,
    );
    await expect(page.locator('link[rel="alternate"][hreflang="nl"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
    const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
    const types = jsonLd.flatMap((s) => [JSON.parse(s)].flat()).map((d) => d['@type']);
    expect(types).toContain('Product');
    expect(types).toContain('BreadcrumbList');
  });

  test('wrong slug redirects permanently, unknown product is a real 404', async ({ request }) => {
    const wrong = await request.get('/en/p/AP-SHELL/old-name', { maxRedirects: 0 });
    expect(wrong.status()).toBe(308);
    expect(wrong.headers().location).toMatch(/\/en\/p\/AP-SHELL\/storm-shell-jacket$/);
    const missing = await request.get('/en/p/DOES-NOT-EXIST/x');
    expect(missing.status()).toBe(404);
  });

  test('sitemap and robots', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).toContain('/en/p/AP-SHELL/storm-shell-jacket');
    expect(sitemap).toContain('hreflang="nl"');
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toMatch(/Sitemap: .*\/sitemap\.xml/);
  });
});
