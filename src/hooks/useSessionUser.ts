import { useEffect, useState } from 'react';
import { getSession, onSessionChange, type SessionUser } from '../services/apiClient';

/** The signed-in user, kept in step with sign-in, sign-out and profile refreshes. */
export function useSessionUser(): SessionUser | null {
  const [user, setUser] = useState<SessionUser | null>(() => getSession()?.user ?? null);
  useEffect(() => onSessionChange((s) => setUser(s?.user ?? null)), []);
  return user;
}
