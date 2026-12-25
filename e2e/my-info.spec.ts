import { test, expect, createEmployee, uid } from './helpers';

test.describe('my info', () => {
  test('an account with no employee record is told so, with no stand-in person', async ({ page, problems }) => {
    await page.goto('/my-info');
    await expect(page.getByText('Your account is not linked to an employee record')).toBeVisible();
    await expect(page.getByText('Sarah')).toHaveCount(0);
    void problems;
  });

  test('an employee edits their own personal and contact details', async ({ browser, api }) => {
    const emp = await createEmployee(api, { jobTitle: 'Accountant', department: 'Finance', phone: '' });
    const username = `ess.${uid()}`;
    const firstPassword = 'First-Passw0rd-7';
    const password = 'Own-Passw0rd-8';
    await api.post('/admin/users', {
      username,
      role: 'ESS',
      empName: emp.name,
      email: emp.email,
      employeeId: emp.id,
      password: firstPassword,
    });

    // A fresh browser session for the employee: their first sign-in asks for a new password
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();
    const failed: string[] = [];
    page.on('response', (r) => {
      if (r.url().includes('/profile/employee') && r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
    });

    await page.goto('/login');
    await page.getByLabel('Username or email').fill(username);
    await page.getByLabel('Password', { exact: true }).fill(firstPassword);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByLabel('Current password').fill(firstPassword);
    await page.getByLabel('New password', { exact: true }).fill(password);
    await page.getByLabel('Confirm new password').fill(password);
    await page.getByRole('button', { name: 'Save password and continue' }).click();
    await expect(page).not.toHaveURL(/\/login/);

    await page.goto('/my-info');
    await expect(page.getByLabel('First name *')).toHaveValue(emp.firstName);
    await expect(page.getByLabel('Employee ID')).toHaveValue(emp.id);

    await page.getByLabel('Middle name').fill('K');
    await page.getByLabel('Nationality').fill('Indian');
    await page.getByLabel('Gender').selectOption('Female');
    await page.getByLabel('Blood type').fill('B+');
    await page.getByRole('button', { name: 'Save details' }).click();
    await expect(page.getByText('Personal details saved')).toBeVisible();

    await page.getByRole('button', { name: /^Contact/ }).click();
    await expect(page.getByLabel('Work email')).toHaveValue(emp.email);
    await page.getByLabel('Phone').fill('+91 98450 12345');
    await page.getByRole('button', { name: 'Save details' }).click();
    await expect(page.getByText('Contact details saved')).toBeVisible();

    await page.getByRole('button', { name: /^Job/ }).click();
    await expect(page.getByText('Accountant')).toBeVisible();
    await expect(page.getByText('Finance').first()).toBeVisible();

    const saved = await api.get(`/employees/${emp._id}`);
    expect(saved.name).toBe(`${emp.firstName} K ${emp.lastName}`);
    expect(saved.nationality).toBe('Indian');
    expect(saved.gender).toBe('Female');
    expect(saved.bloodType).toBe('B+');
    expect(saved.phone).toBe('+91 98450 12345');
    expect(saved.jobTitle).toBe('Accountant');
    expect(failed).toEqual([]);
    await context.close();
  });
});
