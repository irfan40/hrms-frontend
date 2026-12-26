import type { Page } from '@playwright/test';
import { test, expect, createEmployee, uid } from './helpers';

/** The next Monday and Tuesday, so the leave covers exactly two working days. */
function nextMonTue() {
  const d = new Date();
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
  const iso = (x: Date) => x.toISOString().split('T')[0];
  const tue = new Date(d);
  tue.setDate(d.getDate() + 1);
  return { from: iso(d), to: iso(tue) };
}

const selectWithPlaceholder = (page: Page, placeholder: string) =>
  page.locator('select').filter({ has: page.locator('option', { hasText: placeholder }) }).first();

test.describe('leave', () => {
  test('HR grants an entitlement, assigns leave, and the balance goes down', async ({ page, api, problems }) => {
    const leaveType = `Annual ${uid()}`;
    await api.post('/leave/types', { name: leaveType });
    const emp = await createEmployee(api);
    const empName = emp.name || `${emp.firstName} ${emp.lastName}`;

    await page.goto('/leave');
    await page.getByRole('button', { name: 'Leave', exact: true }).click();

    // Entitlement: 10 days for this employee
    await page.getByRole('button', { name: 'Entitlements' }).click();
    await page.getByRole('button', { name: 'Add Entitlement' }).click();
    await page.locator('#entitlement-employee').selectOption({ value: empName });
    await selectWithPlaceholder(page, 'Select Leave Type').selectOption({ label: leaveType });
    await selectWithPlaceholder(page, 'Select Leave Period').selectOption({ index: 1 });
    await page.getByPlaceholder('0').fill('10');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Leave entitlement added successfully.')).toBeVisible();

    // Assign two working days
    await page.getByRole('button', { name: 'Assign Leave' }).click();
    await page.locator('#assign-employee').selectOption({ label: `${empName} (${emp.employeeId})` });
    await selectWithPlaceholder(page, 'Select Leave Type').selectOption({ label: leaveType });
    await expect(page.getByText('Leave Balance: 10.00 Day(s)')).toBeVisible();

    const { from, to } = nextMonTue();
    const dates = page.locator('input[type="date"]');
    await dates.nth(0).fill(from);
    await dates.nth(1).fill(to);
    await page.getByRole('button', { name: 'Assign', exact: true }).click();
    await expect(page.getByText('Leave assigned successfully.')).toBeVisible();

    // The request is stored against the right employee, and the balance reflects it.
    const requests = await api.get(`/leave/requests?employeeName=${encodeURIComponent(empName)}`);
    const mine = (Array.isArray(requests) ? requests : requests.items || []).filter((r: any) => r.leaveType === leaveType);
    expect(mine).toHaveLength(1);
    expect(mine[0].employeeName).toBe(empName);

    await page.locator('#assign-employee').selectOption({ label: `${empName} (${emp.employeeId})` });
    await selectWithPlaceholder(page, 'Select Leave Type').selectOption({ label: leaveType });
    await expect(page.getByText('Leave Balance: 8.00 Day(s)')).toBeVisible();

    // The leave list shows the request with this employee's own remaining balance.
    await page.getByRole('button', { name: 'Leave List' }).click();
    await page.getByPlaceholder('Enter employee name').fill(empName);
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    const row = page.getByRole('row', { name: new RegExp(leaveType) });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText(empName);
    await expect(row.getByRole('cell', { name: '8', exact: true })).toBeVisible();
    void problems;
  });
});
