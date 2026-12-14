import { defineConfig } from 'vitest/config';

// Unit tests only; e2e/ holds the Playwright tests.
export default defineConfig({
  test: { exclude: ['e2e/**', 'node_modules/**', '.next/**'] },
});
