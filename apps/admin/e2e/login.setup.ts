import { test as setup } from '@playwright/test';

import { STORAGE_STATE } from '../playwright.config';

/** Interactive: sign in with Cognito in the opened browser; the session is saved for `signed-in`. */
setup('sign in and save the session', async ({ page, baseURL }) => {
  setup.setTimeout(5 * 60_000);
  await page.goto('/login');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(
    (url) => url.origin === new URL(baseURL!).origin && !url.pathname.startsWith('/login'),
    {
      timeout: 5 * 60_000,
    },
  );
  await page.context().storageState({ path: STORAGE_STATE });
});
