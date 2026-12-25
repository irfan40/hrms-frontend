import { defineConfig } from '@playwright/test';
import { AUTH_FILE } from './e2e/helpers';

const WEB_PORT = process.env.E2E_WEB_PORT || '5180';

/**
 * End-to-end tests run against the real backend and an in-memory MongoDB (see e2e/stack.cjs).
 * Tests share one database and run in order, so they use one worker.
 */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'e2e/.results',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { outputFolder: 'e2e/.report', open: 'never' }]],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: process.env.E2E_BROWSER_CHANNEL ?? 'chrome',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'auth', testMatch: /auth\.setup\.ts/ },
    {
      name: 'app',
      testIgnore: /auth\.setup\.ts/,
      dependencies: ['auth'],
      use: { storageState: AUTH_FILE },
    },
  ],
  webServer: {
    command: 'node e2e/stack.cjs',
    url: `http://localhost:${WEB_PORT}`,
    timeout: 240_000,
    reuseExistingServer: false,
    stdout: 'pipe',
  },
});
