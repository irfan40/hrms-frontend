import { test as base, expect, type Page, type APIRequestContext, request } from '@playwright/test';
import fs from 'node:fs';

export const API_URL = `http://localhost:${process.env.E2E_API_PORT || '5100'}/api/v1`;
export const AUTH_FILE = 'e2e/.auth/admin.json';
export const ADMIN = { username: 'admin', initialPassword: 'Initial-Passw0rd-1', password: 'E2e-Admin-Passw0rd-9' };

/** A short unique suffix so records created by one run never collide. */
export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/** The bearer token saved by auth.setup.ts. */
export function savedToken(): string {
  const state = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8'));
  for (const origin of state.origins || []) {
    const entry = (origin.localStorage || []).find((e: { name: string }) => e.name === 'hrms_session');
    if (entry) return JSON.parse(entry.value).token;
  }
  throw new Error('No saved session; run the auth project first');
}

export interface Api {
  get<T = any>(path: string): Promise<T>;
  post<T = any>(path: string, body?: unknown): Promise<T>;
  put<T = any>(path: string, body?: unknown): Promise<T>;
  patch<T = any>(path: string, body?: unknown): Promise<T>;
}

async function makeApi(ctx: APIRequestContext): Promise<Api> {
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await ctx.fetch(`${API_URL}${path}`, { method, data: body });
    const json = await res.json().catch(() => ({}));
    if (!res.ok()) throw new Error(`${method} ${path} -> ${res.status()}: ${JSON.stringify(json).slice(0, 300)}`);
    return json.data !== undefined ? json.data : json;
  };
  return {
    get: (p) => call('GET', p),
    post: (p, b) => call('POST', p, b),
    put: (p, b) => call('PUT', p, b),
    patch: (p, b) => call('PATCH', p, b),
  };
}

/** Problems seen in the browser while a test ran. */
export interface PageProblems {
  errors: string[];
  failedApi: string[];
  /** Responses a test expects to fail (e.g. a validation 400) are excluded by URL fragment. */
  allow(fragment: string): void;
}

export function watch(page: Page): PageProblems {
  const allowed: string[] = [];
  const problems: PageProblems = {
    errors: [],
    failedApi: [],
    allow: (f) => allowed.push(f),
  };
  page.on('pageerror', (e) => problems.errors.push(String(e.message || e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|favicon|DevTools/.test(m.text())) {
      problems.errors.push(`console: ${m.text().slice(0, 300)}`);
    }
  });
  page.on('response', (res) => {
    const url = res.url();
    if (!url.includes('/api/v1/') || res.status() < 400) return;
    if (allowed.some((f) => url.includes(f))) return;
    problems.failedApi.push(`${res.request().method()} ${url.split('/api/v1')[1]} -> ${res.status()}`);
  });
  page.on('requestfailed', (req) => {
    const url = req.url();
    if (url.includes('/api/v1/') && !/ERR_ABORTED/.test(req.failure()?.errorText || '')) {
      problems.failedApi.push(`${req.method()} ${url.split('/api/v1')[1]} -> ${req.failure()?.errorText}`);
    }
  });
  return problems;
}

/** Test fixtures: `api` talks to the backend as the admin; `problems` fails the test on page errors. */
export const test = base.extend<{ api: Api; problems: PageProblems }>({
  api: async ({}, provide) => {
    const ctx = await request.newContext({ extraHTTPHeaders: { Authorization: `Bearer ${savedToken()}` } });
    await provide(await makeApi(ctx));
    await ctx.dispose();
  },
  problems: async ({ page }, provide) => {
    const problems = watch(page);
    await provide(problems);
    expect(problems.errors, 'browser errors').toEqual([]);
    expect(problems.failedApi, 'failed API calls').toEqual([]);
  },
});

export { expect };

/** Creates an employee through the API and returns the stored record. */
export async function createEmployee(api: Api, overrides: Record<string, unknown> = {}) {
  const id = uid();
  return api.post('/employees', {
    firstName: 'Test',
    lastName: `Person ${id}`,
    email: `test.${id}@example.test`,
    department: 'Engineering',
    jobTitle: 'Engineer',
    ...overrides,
  });
}
