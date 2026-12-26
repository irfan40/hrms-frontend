import { test, expect, uid } from './helpers';

test.describe('employees', () => {
  test('HR adds an employee through the form and finds them in the list', async ({ page, api, problems }) => {
    const id = uid();
    const first = 'Asha';
    const last = `Menon ${id}`;

    await page.goto('/employees/list');
    await page.getByRole('button', { name: 'Add Employee' }).click();
    await page.getByPlaceholder('First Name').fill(first);
    await page.getByPlaceholder('Last Name').fill(last);
    await page.getByPlaceholder('Work email').fill(`asha.${id}@example.test`);
    await page.getByPlaceholder('Phone').fill('+91 90000 12345');
    await page.getByRole('button', { name: 'Save', exact: true }).click();

    await expect(page.getByText(/employee (added|created|saved)/i).first()).toBeVisible();
    await page.getByPlaceholder('Search employees...').fill(last);
    await expect(page.getByRole('cell', { name: new RegExp(last) }).first()).toBeVisible();

    // The record really exists in the backend, with exactly what was typed (nothing invented).
    const list = await api.get(`/employees?search=${encodeURIComponent(last)}`);
    const saved = (Array.isArray(list) ? list : list.items).find((e: any) => (e.name || '').includes(last));
    expect(saved).toBeTruthy();
    expect(saved.email).toBe(`asha.${id}@example.test`);
    expect(saved.phone).toBe('+91 90000 12345');
    // Fields the form didn't ask for stay empty instead of getting invented values.
    expect(saved.gender || '').toBe('');
    expect(saved.maritalStatus || '').toBe('');
    expect(saved.location || '').toBe('');
    void problems;
  });

  test('the form refuses an employee without an email instead of inventing one', async ({ page, problems }) => {
    await page.goto('/employees/list');
    await page.getByRole('button', { name: 'Add Employee' }).click();
    await page.getByPlaceholder('First Name').fill('No');
    await page.getByPlaceholder('Last Name').fill(`Email ${uid()}`);
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    // Native validation keeps the form open; nothing is sent to the API.
    await expect(page.getByPlaceholder('Work email')).toBeFocused();
    void problems;
  });

  test('HR adds a department', async ({ page, api, problems }) => {
    const name = `Quality ${uid()}`;
    await page.goto('/employees/department');
    await page.getByPlaceholder('e.g. Quality Assurance').fill(name);
    await page.getByPlaceholder('e.g. QA').fill(`QA${uid().slice(-4)}`);
    await page.getByRole('button', { name: 'Add Department' }).click();
    await expect(page.getByText(name).first()).toBeVisible();

    const departments = await api.get('/admin/departments');
    const list = Array.isArray(departments) ? departments : departments.items || [];
    expect(list.some((d: any) => d.name === name)).toBe(true);
    void problems;
  });
});
