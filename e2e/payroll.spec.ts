import type { Page } from '@playwright/test';
import { test, expect, createEmployee, uid } from './helpers';

async function requestPayment(page: Page, emp: any, amount: string, reason: string) {
  await page.getByRole('button', { name: 'Submit Request' }).click();
  const dialog = page.getByRole('dialog', { name: 'Submit Pay on Request' });
  await dialog.locator('select').selectOption({ value: emp.employeeId });
  await dialog.getByPlaceholder('e.g. 1500').fill(amount);
  await dialog.getByPlaceholder('e.g. Relocation assistance or urgent medical stipend').fill(reason);
  await dialog.getByRole('button', { name: 'Submit Request' }).click();
  await expect(dialog).toBeHidden();
}

test.describe('payroll pay on request', () => {
  test('a request is submitted, approved by the signed-in user, and paid', async ({ page, api, problems }) => {
    const emp = await createEmployee(api, { department: 'Finance' });
    const reason = `Relocation deposit ${uid()}`;

    await page.goto('/payroll/one-tap?tab=pay-on-request');
    await requestPayment(page, emp, '1500', reason);

    const row = page.getByRole('row', { name: new RegExp(reason) });
    await expect(row).toContainText('Pending Review');
    await row.getByRole('button', { name: 'Approve' }).click();
    await expect(row).toContainText('Approved & Paid');
    await expect(row.getByRole('button', { name: 'Approve' })).toHaveCount(0);

    const records = await api.get('/payroll/records?category=pay-on-request&limit=200');
    const saved = (Array.isArray(records) ? records : records.items || []).find(
      (r: any) => r.payOnRequestDetails?.reason === reason,
    );
    expect(saved.status).toBe('Paid');
    expect(saved.paidAmount).toBe(1500);
    expect(saved.payOnRequestDetails.approvedBy).toBe('Test Admin');
    void problems;
  });

  test('a rejected request shows as rejected and cannot be approved later', async ({ page, api, problems }) => {
    const emp = await createEmployee(api, { department: 'Finance' });
    const reason = `Gadget allowance ${uid()}`;

    await page.goto('/payroll/one-tap?tab=pay-on-request');
    await requestPayment(page, emp, '200', reason);
    const row = page.getByRole('row', { name: new RegExp(reason) });
    await row.getByRole('button', { name: 'Reject' }).click();
    await expect(row).toContainText('Rejected');
    await expect(row.getByRole('button', { name: 'Approve' })).toHaveCount(0);
    void problems;
  });
});
