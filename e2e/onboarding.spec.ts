import { test, expect, uid } from './helpers';

test.describe('onboarding', () => {
  test('a new joiner is added, marked ready, and converted to an employee with only real details', async ({
    page,
    api,
    problems,
  }) => {
    const id = uid();
    const department = `Data ${id}`;
    await api.post('/admin/departments', { name: department, code: `D${id.slice(-5)}` });
    const name = `Ravi Kumar ${id}`;
    const email = `ravi.${id}@example.test`;

    await page.goto('/onboarding/final-list');
    await page.getByRole('button', { name: 'Add Candidate' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Add Candidate to Onboarding' });
    await dialog.getByPlaceholder('e.g. John Doe').fill(name);
    await dialog.getByPlaceholder('john.doe@example.com').fill(email);
    await dialog.getByPlaceholder('Senior Software Engineer').fill('Data Engineer');
    // Departments come from Admin, and no salary is pre-filled.
    await dialog.locator('select').first().selectOption({ label: department });
    await expect(dialog.getByPlaceholder('$150,000')).toHaveValue('');
    await dialog.getByRole('button', { name: 'Add to Pipeline' }).click();
    await expect(page.getByText(`Candidate ${name} added to onboarding pipeline`)).toBeVisible();

    // Stage actions live on the candidate detail pages, which have a candidate selector.
    const choose = async () =>
      page
        .locator('select')
        .filter({ has: page.locator('option', { hasText: name }) })
        .selectOption({ label: `${name} — Data Engineer (${department})` });

    // The contract and NDA must be signed before the candidate can be marked ready.
    problems.allow('/onboarding/candidates/');
    await page.goto('/onboarding/documents');
    await choose();
    await page.getByRole('button', { name: 'Mark Ready to Join' }).click();
    await expect(page.getByText(/Employment Contract must be signed/)).toBeVisible();

    for (const tab of ['Employment Contract', 'Non-Disclosure Agreement (NDA)']) {
      await page.getByRole('button', { name: tab }).click();
      await page.getByRole('button', { name: 'Mark Signed' }).click();
      await expect(page.getByText(/document marked as Signed/).last()).toBeVisible();
    }
    await page.getByRole('button', { name: 'Mark Ready to Join' }).click();
    await page.getByRole('button', { name: 'Convert to Employee' }).click();
    await expect(page.getByText(`Candidate ${name} successfully converted to Employee`)).toBeVisible();

    const list = await api.get(`/employees?search=${encodeURIComponent(email)}`);
    const emp = (Array.isArray(list) ? list : list.items).find((e: any) => e.email === email);
    expect(emp).toBeTruthy();
    expect(emp.department).toBe(department);
    expect(emp.jobTitle).toBe('Data Engineer');
    expect(emp.phone || '').toBe('');
    expect(emp.location || '').not.toBe('Headquarters');

    const candidates = await api.get('/onboarding/candidates');
    const cand = (Array.isArray(candidates) ? candidates : candidates.items || []).find((c: any) => c.email === email);
    expect(cand.startDate).toBe('');
    expect(cand.status).toBe('Completed');
    void problems;
  });
});
