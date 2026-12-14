import { existsSync } from 'node:fs';

import { defineConfig, devices } from '@playwright/test';

export const STORAGE_STATE = 'e2e/.auth/admin.json';

/**
 * End-to-end tests run against a running back-office (docker compose or `pnpm dev`).
 *
 * - `access`: needs no account; checks route protection and the backend proxy.
 * - `signed-in`: runs only when a saved session exists. Create it once with `pnpm e2e:login`,
 *   which opens a browser where you sign in with your Cognito user (the session lasts 12 hours).
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    locale: 'en-US',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'access', testMatch: /access\.spec\.ts/, use: { ...devices['Desktop Chrome'] } },
    {
      name: 'signed-in',
      testMatch: /signed-in\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: existsSync(STORAGE_STATE) ? STORAGE_STATE : undefined,
      },
    },
    {
      name: 'login',
      testMatch: /login\.setup\.ts/,
      use: { ...devices['Desktop Chrome'], headless: false },
    },
  ],
});
