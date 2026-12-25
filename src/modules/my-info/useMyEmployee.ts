import { useCallback, useEffect, useState } from 'react';
import { API_BASE_URL } from '../../services/apiClient';
import { useSessionUser } from '../../hooks/useSessionUser';
import type { Employee } from '../../types/employee';

type State =
  | { status: 'loading' }
  | { status: 'unlinked' }
  | { status: 'error'; message: string }
  | { status: 'ready'; employee: Employee };

/** Personal details an employee may change on their own record. */
export type OwnDetails = Partial<
  Pick<
    Employee,
    | 'firstName' | 'middleName' | 'lastName' | 'phone' | 'otherId' | 'licenseNumber' | 'licenseExpiry'
    | 'nationality' | 'maritalStatus' | 'dob' | 'gender' | 'bloodType' | 'customField'
  >
>;

const OWN_RECORD_URL = `${API_BASE_URL}/profile/employee`;

const toEmployee = (raw: any): Employee => ({ ...raw, id: raw.employeeId || raw.id || raw._id || '' });

async function errorMessage(res: Response, fallback: string): Promise<string> {
  const body = await res.json().catch(() => ({}));
  return body?.error?.message || body?.message || fallback;
}

/** The signed-in user's own employee record (GET/PATCH /profile/employee). */
export function useMyEmployee() {
  const me = useSessionUser();
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(async () => {
    if (!me) return;
    setState({ status: 'loading' });
    try {
      const res = await fetch(OWN_RECORD_URL);
      if (!res.ok) throw new Error(await errorMessage(res, `Could not load your record (HTTP ${res.status})`));
      const body = await res.json();
      setState(body.data ? { status: 'ready', employee: toEmployee(body.data) } : { status: 'unlinked' });
    } catch (err) {
      setState({ status: 'error', message: err instanceof Error ? err.message : 'Could not load your record' });
    }
  }, [me]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = useCallback(async (updates: OwnDetails) => {
    const res = await fetch(OWN_RECORD_URL, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error(await errorMessage(res, `Could not save (HTTP ${res.status})`));
    const employee = toEmployee((await res.json()).data);
    setState({ status: 'ready', employee });
    return employee;
  }, []);

  return { state, save, reload: load };
}

/** What to show instead of a form while the record is loading or missing. */
export function myEmployeeNotice(state: State): string | null {
  if (state.status === 'loading') return 'Loading your record';
  if (state.status === 'unlinked') return 'Your account is not linked to an employee record. Ask HR to link it.';
  if (state.status === 'error') return state.message;
  return null;
}
