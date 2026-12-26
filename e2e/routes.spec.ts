import fs from 'node:fs';
import { test, expect } from './helpers';

/**
 * Every concrete route declared in App.tsx, every sidebar link (several pages pick their tab
 * from the query string, e.g. /recruitment?tab=candidates), plus the profile sub-pages.
 */
function appRoutes(): string[] {
  const app = fs.readFileSync('src/App.tsx', 'utf8');
  const paths = [...app.matchAll(/path="([^"]+)"/g)].map((m) => m[1]);
  const concrete = paths.filter((p) => p.startsWith('/') && !p.includes(':') && !p.includes('*') && p !== '/login');
  const sidebar = fs.readFileSync('src/components/layout/Sidebar.tsx', 'utf8');
  const links = [...sidebar.matchAll(/path: '([^']+)'/g)].map((m) => m[1]).filter((p) => p.startsWith('/'));
  const profile = ['home', 'info', 'data', 'security', 'people', 'payments', 'help'].map((p) => `/profile/${p}`);
  return [...new Set([...concrete, ...links, ...profile])];
}

test.describe('every page loads on an empty database', () => {
  for (const route of appRoutes()) {
    test(route, async ({ page, problems }) => {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      await expect(page, 'should stay signed in').not.toHaveURL(/\/login/);
      const text = (await page.locator('body').innerText()).trim();
      expect(text.length, 'page should render content').toBeGreaterThan(20);
      expect(text).not.toMatch(/Unexpected Application Error|Something went wrong|This page could not be displayed/i);
      void problems;
    });
  }
});
