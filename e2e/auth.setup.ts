import { test as setup, expect } from '@playwright/test';
import fs from 'node:fs';
import { ADMIN, AUTH_FILE, watch } from './helpers';

setup('admin signs in for the first time and sets a new password', async ({ page }) => {
  const problems = watch(page);
  problems.allow('/auth/login'); // the wrong-password attempt below is expected to fail

  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login/);

  // Wrong password shows an error and stays on the sign-in form
  await page.getByLabel('Username or email').fill(ADMIN.username);
  await page.getByLabel('Password', { exact: true }).fill('not-the-password-1');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText(/invalid|incorrect/i)).toBeVisible();

  // First sign-in with the bootstrap password forces a password change
  await page.getByLabel('Password', { exact: true }).fill(ADMIN.initialPassword);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByLabel('Current password').fill(ADMIN.initialPassword);
  await page.getByLabel('New password', { exact: true }).fill(ADMIN.password);
  await page.getByLabel('Confirm new password').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Save password and continue' }).click();

  await expect(page).toHaveURL(/\/dashboard/);
  expect(problems.errors).toEqual([]);
  expect(problems.failedApi).toEqual([]);

  fs.mkdirSync('e2e/.auth', { recursive: true });
  await page.context().storageState({ path: AUTH_FILE });
});
