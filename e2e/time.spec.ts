import type { Page } from '@playwright/test';
import { test, expect, createEmployee } from './helpers';

const label = (e: any) => `${e.name || `${e.firstName} ${e.lastName}`}${e.employeeId ? ` (${e.employeeId})` : ''}`;

async function pickEmployee(page: Page, scope: ReturnType<Page['getByRole']> | Page, fieldLabel: string, emp: any) {
  await scope.getByLabel(fieldLabel).selectOption({ label: label(emp) });
}

test.describe('time and attendance', () => {
  test('an employee is punched in and out, and the record appears', async ({ page, api, problems }) => {
    const emp = await createEmployee(api);

    await page.goto('/time/attendance');
    await page.getByRole('tab', { name: 'Punch in/out' }).click();
    await pickEmployee(page, page, 'Employee', emp);
    await expect(page.getByText('Not punched in today')).toBeVisible();

    await page.getByLabel('Time').fill('09:00');
    await page.getByLabel('Note').fill('Morning shift');
    await page.getByRole('button', { name: 'Punch in' }).click();
    await expect(page.getByText(/Punched in since/)).toBeVisible();

    await page.getByLabel('Time').fill('17:30');
    await page.getByRole('button', { name: 'Punch out' }).click();
    await expect(page.getByText('Not punched in today')).toBeVisible();

    await page.getByRole('tab', { name: 'Employee records' }).click();
    await page.getByPlaceholder('Employee name').fill(emp.lastName);
    await page.getByRole('button', { name: 'View' }).click();
    const row = page.getByRole('row', { name: new RegExp(emp.lastName) });
    await expect(row).toContainText('Morning shift');
    await expect(row).toContainText('8.50');
    await expect(row).toContainText('Completed');
    void problems;
  });

  test('attendance configuration saves and reloads', async ({ page, problems }) => {
    await page.goto('/time/attendance');
    await page.getByRole('tab', { name: 'Configuration' }).click();
    const toggle = page.getByLabel('Employee can edit/delete own attendance records');
    const before = await toggle.isChecked();
    await toggle.setChecked(!before);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Attendance configuration saved')).toBeVisible();

    await page.reload();
    await page.getByRole('tab', { name: 'Configuration' }).click();
    await expect(page.getByLabel('Employee can edit/delete own attendance records')).toBeChecked({ checked: !before });
    void problems;
  });

  test('overtime is logged, approved, and shows in the overtime pool', async ({ page, api, problems }) => {
    const emp = await createEmployee(api);

    await page.goto('/time/overtime');
    await page.getByRole('button', { name: 'Log overtime' }).click();
    const dialog = page.getByRole('dialog', { name: 'Log overtime' });
    await pickEmployee(page, dialog, 'Employee', emp);
    await dialog.getByLabel('Hours').fill('3');
    await dialog.getByLabel('Hourly rate').fill('20');
    await dialog.getByLabel('Reason').fill('Release night');
    await dialog.getByRole('button', { name: 'Log overtime' }).click();
    await expect(dialog).toBeHidden();

    const row = page.getByRole('row', { name: new RegExp(emp.lastName) });
    await expect(row).toContainText('Pending');
    await expect(row).toContainText('$90.00'); // 3 h x $20 x 1.5
    await row.getByRole('button', { name: 'Approve' }).click();
    await expect(row).toContainText('Approved');

    await page.goto('/time/overtime-pool');
    await expect(page.getByRole('row', { name: new RegExp(emp.lastName) })).toContainText('Approved');
    void problems;
  });

  test('a replacement shift is recorded and earns a day off', async ({ page, api, problems }) => {
    const absent = await createEmployee(api);
    const cover = await createEmployee(api);

    await page.goto('/time/replacement');
    await page.getByRole('button', { name: 'Request replacement' }).click();
    const dialog = page.getByRole('dialog');
    await pickEmployee(page, dialog, 'Absent employee', absent);
    await pickEmployee(page, dialog, 'Substitute', cover);
    await dialog.getByLabel('Reason').fill('Sick leave cover');
    await dialog.getByRole('button', { name: 'Request replacement' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('row', { name: new RegExp(cover.lastName) })).toBeVisible();

    await page.goto('/time/wake-off');
    await expect(page.getByRole('row', { name: new RegExp(cover.lastName) })).toContainText(absent.lastName);
    void problems;
  });

  test('time reports run against real data', async ({ page, problems }) => {
    await page.goto('/time/report');
    await page.getByRole('button', { name: 'View' }).click();
    await expect(page.getByRole('heading', { name: 'Project report' })).toBeVisible();

    await page.getByRole('tab', { name: 'Attendance summary' }).click();
    await page.getByRole('button', { name: 'View' }).click();
    // Employees created by earlier tests appear in the summary.
    await expect(page.getByText(/\d+ employees?/).first()).toBeVisible();
    await expect(page.getByRole('row').nth(1)).toBeVisible();
    void problems;
  });

  test('HR records an office timesheet for a chosen employee', async ({ page, api, problems }) => {
    const emp = await createEmployee(api, { location: 'Pune office' });

    await page.goto('/time/timesheets');
    await page.getByRole('button', { name: 'Add Office Timesheet' }).first().click();
    const dialog = page.locator('form').filter({ has: page.getByRole('button', { name: 'Save Record' }) });
    await dialog.getByPlaceholder('Search or enter name...').fill(emp.name);
    // Choosing the employee fills in their code and office from their record, nothing invented
    await expect(dialog.locator('input.font-mono').first()).toHaveValue(emp.id);
    await dialog.getByPlaceholder('09:00 AM').fill('09:00 AM');
    await dialog.getByPlaceholder('05:30 PM').fill('05:00 PM');
    await dialog.getByRole('button', { name: 'Save Record' }).click();
    await expect(page.getByText('Timesheet record created successfully')).toBeVisible();

    const sheets = await api.get('/time/timesheets?workType=office');
    const mine = sheets.find((t: any) => t.employeeCode === emp.id);
    expect(mine).toBeTruthy();
    expect(String(mine.employeeId?._id || mine.employeeId)).toBe(emp._id);
    expect(mine.officeLocation).toBe('Pune office');
    expect(mine.companyName || '').toBe('');
    void problems;
  });
});
