import { test, expect, uid } from './helpers';

test.describe('company documents', () => {
  test('a document is added with a real link, opened, and deleted', async ({ page, api, problems }) => {
    const title = `Remote work policy ${uid()}`;
    const link = 'https://example.com/policies/remote-work.pdf';

    await page.goto('/self-service/company-docs');
    await page.getByRole('button', { name: 'Upload New Document' }).click();
    await page.getByPlaceholder('e.g. Remote Work Policy 2024').fill(title);
    await page.getByPlaceholder('https://').fill(link);
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByText('Document added')).toBeVisible();

    const row = page.locator('div', { hasText: title }).filter({ has: page.getByTitle('Open file') }).last();
    await expect(row).toBeVisible();

    // "Open file" opens the stored link rather than pretending to download.
    const popup = page.waitForEvent('popup');
    await row.getByTitle('Open file').click();
    expect((await popup).url()).toBe(link);
    await (await popup).close();

    const docs = await api.get('/employee-documents');
    const saved = (Array.isArray(docs) ? docs : docs.items || []).find((d: any) => (d.name || d.title) === title);
    expect(saved?.fileUrl).toBe(link);

    page.once('dialog', (d) => d.accept());
    await row.getByTitle('Delete').click();
    await expect(page.getByText('Document deleted')).toBeVisible();
    await expect(page.getByText(title)).toHaveCount(0);
    void problems;
  });
});

test.describe('support', () => {
  test('a ticket is raised by the signed-in user and appears in the list', async ({ page, problems }) => {
    const subject = `Cannot reach VPN ${uid()}`;
    await page.goto('/support/tickets');
    await page.getByRole('button', { name: 'Create Ticket' }).first().click();

    // The requester defaults to the signed-in user, not an invented person.
    await expect(page.getByText('Sarah Joseph')).toHaveCount(0);
    await page.getByPlaceholder('e.g. Cannot access staging VPN or Okta SSO error').fill(subject);
    await page
      .getByPlaceholder('Provide steps to reproduce, error codes, and urgency notes...')
      .fill('VPN client times out after sign-in on the office network.');
    await page.getByRole('button', { name: 'Submit Ticket' }).click();

    await expect(page.getByText(subject).first()).toBeVisible();
    void problems;
  });
});

test.describe('session', () => {
  test('signing out ends the session and protects pages again', async ({ browser }) => {
    // A fresh context with its own sign-in, so the shared session used by other tests stays valid.
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();
    await page.goto('/login');
    await page.getByLabel('Username or email').fill('admin');
    await page.getByLabel('Password', { exact: true }).fill('E2e-Admin-Passw0rd-9');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/employees/list');
    await expect(page).toHaveURL(/\/login/);
    await context.close();
  });
});
