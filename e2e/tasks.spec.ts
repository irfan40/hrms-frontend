import { test, expect, createEmployee, uid } from './helpers';

test.describe('tasks', () => {
  test('a task is created, assigned to a real employee, and stored', async ({ page, api, problems }) => {
    const emp = await createEmployee(api, { department: 'Operations' });
    const empName = emp.name || `${emp.firstName} ${emp.lastName}`;
    const title = `Rotate VPN certificates ${uid()}`;

    await page.goto('/tasks/kanban');
    await page.getByTitle('Add New Task').click();
    await page.getByPlaceholder('e.g. Implement Multi-Region VPC Peering').fill(title);
    await page.getByLabel('Due Date').fill('2027-01-15');
    await page
      .locator('select')
      .filter({ has: page.locator('option', { hasText: 'Unassigned' }) })
      .selectOption({ label: `${empName} (Operations)` });
    await page.getByRole('button', { name: 'Create Task' }).click();
    await expect(page.getByText(`Task "${title}" created successfully`)).toBeVisible();
    await expect(page.getByText(title).filter({ visible: true }).first()).toBeVisible();

    const tasks = await api.get('/tasks');
    const saved = (Array.isArray(tasks) ? tasks : tasks.items || []).find((t: any) => t.title === title);
    expect(saved).toBeTruthy();
    expect(saved.assigneeName).toBe(empName);
    expect(saved.dueDate).toBe('2027-01-15');
    void problems;
  });
});
