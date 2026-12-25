/**
 * Session and transport for every call to the HRMS API.
 *
 * The backend issues a signed access token at sign-in; it is the only proof of identity it accepts
 * (identity headers such as x-user-id are ignored server-side). `installAuthFetch` wraps
 * `window.fetch` once at start-up so that every existing service call to the API carries that token,
 * whatever headers the service itself built, and so that an expired or revoked session sends the
 * user back to the sign-in page instead of leaving screens half-loaded.
 */

export type UserRole = 'Admin' | 'HR' | 'Manager' | 'ESS';

export interface SessionUser {
  id: string;
  username: string;
  name: string;
  email?: string;
  role: UserRole;
  employeeId?: string;
  mustChangePassword?: boolean;
}

export interface Session {
  token: string;
  expiresAt: number; // epoch ms
  user: SessionUser;
  /** Present when the session came from LetGetIn single sign-on. */
  letgetin?: { orgName?: string; status?: string; trialExpiresAt?: string | null };
}

export const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');

const SESSION_KEY = 'hrms_session';
const LEGACY_KEYS = ['hr_demo_auth', 'letgetin_huremaso_session', 'token', 'auth_token', 'user', 'userId', 'userName', 'userRole'];
export const SESSION_EVENT = 'hrms:session';

const listeners = new Set<(s: Session | null) => void>();

export function getSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    if (!s?.token || !s.user || typeof s.expiresAt !== 'number' || s.expiresAt <= Date.now()) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return s;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function setSession(s: Session | null): void {
  if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  else localStorage.removeItem(SESSION_KEY);
  // Values left by the old demo sign-in must never be mistaken for a session.
  LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
  listeners.forEach((fn) => fn(s));
}

export function onSessionChange(fn: (s: Session | null) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const apiOrigin = (() => {
  try {
    return new URL(API_BASE_URL, window.location.origin);
  } catch {
    return null;
  }
})();

/** True for requests addressed to our API (absolute base URL, or a same-origin /api path via the dev proxy). */
function isApiRequest(url: URL): boolean {
  if (apiOrigin && url.origin === apiOrigin.origin && url.pathname.startsWith(apiOrigin.pathname.replace(/\/api\/v1$/, '/api'))) return true;
  return url.origin === window.location.origin && url.pathname.startsWith('/api/');
}

const PUBLIC_API_PATHS = ['/auth/login', '/auth/letgetin'];

let installed = false;

export function installAuthFetch(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  const nativeFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request = new Request(input, init);
    let url: URL;
    try {
      url = new URL(request.url, window.location.origin);
    } catch {
      return nativeFetch(request);
    }
    if (!isApiRequest(url)) return nativeFetch(request);

    const headers = new Headers(request.headers);
    // Identity comes from the token alone; drop any client-asserted identity or placeholder token.
    for (const name of Array.from(headers.keys())) {
      if (name.toLowerCase().startsWith('x-user-')) headers.delete(name);
    }
    const session = getSession();
    if (session) headers.set('Authorization', `Bearer ${session.token}`);
    else headers.delete('Authorization');

    const response = await nativeFetch(new Request(request, { headers }));

    const isPublic = PUBLIC_API_PATHS.some((p) => url.pathname.endsWith(p));
    if (response.status === 401 && !isPublic && session) {
      setSession(null);
      window.dispatchEvent(new CustomEvent(SESSION_EVENT, { detail: { reason: 'expired' } }));
    }
    return response;
  };
}

// ---- Auth API ---------------------------------------------------------------

interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
  message?: string;
  error?: { message?: string; code?: string };
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  const body = (await res.json().catch(() => ({}))) as ApiEnvelope<T>;
  if (!res.ok) {
    throw new ApiError(body.error?.message || body.message || `Request failed (${res.status})`, res.status, body.error?.code);
  }
  return body.data as T;
}

interface TokenResponse {
  token: string;
  expiresAt: string | number;
  user: SessionUser;
  letgetin?: Session['letgetin'];
}

function toSession(r: TokenResponse): Session {
  const expiresAt = typeof r.expiresAt === 'number' ? r.expiresAt : new Date(r.expiresAt).getTime();
  return { token: r.token, expiresAt, user: r.user, letgetin: r.letgetin };
}

export const authApi = {
  async login(username: string, password: string): Promise<Session> {
    const s = toSession(await call<TokenResponse>('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }));
    setSession(s);
    return s;
  },

  /** Exchanges a LetGetIn hand-off token; the backend verifies it with LetGetIn and maps it to an existing account. */
  async letgetin(token: string): Promise<Session> {
    const s = toSession(await call<TokenResponse>('/auth/letgetin', { method: 'POST', body: JSON.stringify({ token }) }));
    setSession(s);
    return s;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<Session> {
    const prev = getSession();
    const s = toSession(
      await call<TokenResponse>('/auth/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) })
    );
    s.letgetin = s.letgetin ?? prev?.letgetin;
    setSession(s);
    return s;
  },

  /** Refreshes the stored user from the server; a revoked session surfaces as a 401 and is cleared. */
  async me(): Promise<SessionUser | null> {
    const s = getSession();
    if (!s) return null;
    const user = await call<SessionUser>('/auth/me');
    const current = getSession();
    if (current && current.token === s.token) setSession({ ...current, user: { ...current.user, ...user } });
    return user;
  },

  async logout(): Promise<void> {
    try {
      if (getSession()) await call('/auth/logout', { method: 'POST' });
    } catch {
      // The local session is cleared regardless; the token also expires on its own.
    } finally {
      setSession(null);
    }
  },
};
