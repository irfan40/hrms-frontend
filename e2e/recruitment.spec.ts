import { test, expect, uid } from './helpers';

test.describe('recruitment', () => {
  test('a vacancy is created and listed', async ({ page, api, problems }) => {
    const team = `Platform ${uid()}`;
    await page.goto('/recruitment?tab=vacancies');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await page.getByPlaceholder('e.g. Node Js, Engineering, Frontend Team').fill(team);
    await page.getByPlaceholder('Select or enter Job Title').fill('Backend Engineer');
    await page.getByPlaceholder('Select or enter Hiring Manager').fill('Test Admin');
    await page.getByRole('button', { name: 'Save Vacancy' }).click();
    await expect(page.getByText('Vacancy created successfully')).toBeVisible();
    await expect(page.getByText(team).filter({ visible: true }).first()).toBeVisible();

    const vacancies = await api.get('/recruitment/vacancies');
    const list = Array.isArray(vacancies) ? vacancies : vacancies.items || [];
    expect(list.some((v: any) => v.department === team && v.jobTitle === 'Backend Engineer')).toBe(true);
    void problems;
  });

  test('a candidate is added with the details typed, and no invented email', async ({ page, api, problems }) => {
    const id = uid();
    const name = `Maya Krishnan ${id}`;
    await page.goto('/recruitment?tab=candidates');

    // Without an email the form refuses, rather than making one up
    await page.getByRole('button', { name: 'Add New Candidate' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByPlaceholder('e.g. Maya Krishnan').fill(name);
    await dialog.getByRole('button', { name: 'Add Candidate' }).click();
    await expect(page.getByText('Candidate email is required')).toBeVisible();

    await dialog.getByPlaceholder('maya.k@example.com').fill(`maya.${id}@example.test`);
    await dialog.getByPlaceholder('+91 98450 12345').fill('+91 98450 00001');
    await dialog.getByPlaceholder('React, Node.js, TypeScript, AWS, Docker').fill('Go, Postgres');
    await dialog.getByRole('button', { name: 'Add Candidate' }).click();
    await expect(page.getByText(`Candidate "${name}" added`, { exact: false })).toBeVisible();
    await expect(page.getByText(name).filter({ visible: true }).first()).toBeVisible();

    const candidates = await api.get(`/recruitment/candidates?search=${encodeURIComponent(name)}`);
    const saved = (Array.isArray(candidates) ? candidates : candidates.items || []).find((c: any) => c.name === name);
    expect(saved?.email).toBe(`maya.${id}@example.test`);
    expect(saved?.phone).toBe('+91 98450 00001');
    void problems;
  });
});
