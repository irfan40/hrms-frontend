import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { employeeService } from '../../../services/employeeService';
import { getSession } from '../../../services/apiClient';

export interface EmployeeOption {
  _id: string;
  code: string;
  name: string;
  department: string;
}

/** Loads real employees once. `_id` is the Mongo id the time APIs expect. */
export function useEmployeeOptions() {
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    employeeService
      .getEvery()
      .then((list) => {
        if (!alive) return;
        setEmployees(
          list
            .map((e: any) => ({
              _id: String(e._id || ''),
              code: String(e.employeeId || e.id || ''),
              name: e.name || `${e.firstName || ''} ${e.lastName || ''}`.trim(),
              department: e.department || '',
            }))
            .filter((e) => e._id),
        );
      })
      .catch(() => alive && setEmployees([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return { employees, loading };
}

export function currentUserName(): string {
  return getSession()?.user?.name || 'Manager';
}

/** Fetch a list and its metrics together; exposes reload for after mutations. */
export function useTimeRecords<T>(loadList: () => Promise<T[]>, loadMetrics: () => Promise<any>) {
  const [items, setItems] = useState<T[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, m] = await Promise.all([loadList(), loadMetrics()]);
      setItems(Array.isArray(list) ? list : []);
      setMetrics(m || null);
    } catch (err: any) {
      setError(err?.message || 'Could not load records');
      setItems([]);
      setMetrics(null);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { items, metrics, loading, error, reload };
}

export const money = (n: number | undefined | null) =>
  `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const PageHeader: React.FC<{
  title: string;
  description: string;
  actions?: React.ReactNode;
}> = ({ title, description, actions }) => (
  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
    <div className="space-y-1">
      <h1 className="text-xl font-semibold text-slate-900 m-0">{title}</h1>
      <p className="text-sm text-slate-500 m-0">{description}</p>
    </div>
    {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

export const StatCard: React.FC<{ label: string; value: React.ReactNode; note?: string }> = ({ label, value, note }) => (
  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
    <div className="text-[13px] text-slate-500">{label}</div>
    <div className="text-2xl font-medium text-slate-900 font-mono tabular-nums">{value}</div>
    {note && <div className="text-xs text-slate-500">{note}</div>}
  </div>
);

const STATUS_TONE: Record<string, string> = {
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Approved for Payroll': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Processed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Disbursed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const StatusPill: React.FC<{ status: string }> = ({ status }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-xs ${
      STATUS_TONE[status] || 'bg-amber-50 text-amber-700 border-amber-200'
    }`}
  >
    {status}
  </span>
);

export const SearchBox: React.FC<{ value: string; onChange: (v: string) => void; placeholder?: string }> = ({
  value,
  onChange,
  placeholder = 'Search',
}) => (
  <div className="relative w-full md:w-64">
    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 h-9 text-sm text-slate-800 outline-none focus:border-[#006666]"
    />
  </div>
);

export const TableCard: React.FC<{
  title: string;
  description?: string;
  toolbar?: React.ReactNode;
  headers: string[];
  loading: boolean;
  error: string | null;
  emptyText: string;
  rowCount: number;
  children: React.ReactNode;
  onRetry?: () => void;
}> = ({ title, description, toolbar, headers, loading, error, emptyText, rowCount, children, onRetry }) => (
  <div className="bg-white border border-slate-200 rounded-xl">
    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-5 border-b border-slate-200">
      <div>
        <h3 className="text-sm font-medium text-slate-900 m-0">{title}</h3>
        {description && <p className="text-xs text-slate-500 mt-0.5 m-0">{description}</p>}
      </div>
      {toolbar}
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500 text-xs bg-slate-50">
            {headers.map((h) => (
              <th key={h} className="py-2.5 px-4 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-700">
          {loading ? (
            <tr>
              <td colSpan={headers.length} className="py-10 px-4 text-center text-slate-500">
                Loading
              </td>
            </tr>
          ) : error ? (
            <tr>
              <td colSpan={headers.length} className="py-10 px-4 text-center text-rose-700">
                {error}
                {onRetry && (
                  <button type="button" onClick={onRetry} className="ml-2 underline text-slate-700 cursor-pointer">
                    Retry
                  </button>
                )}
              </td>
            </tr>
          ) : rowCount === 0 ? (
            <tr>
              <td colSpan={headers.length} className="py-10 px-4 text-center text-slate-500">
                {emptyText}
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  </div>
);

export const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label className="block space-y-1">
    <span className="text-[13px] text-slate-600">{label}</span>
    {children}
  </label>
);

export const inputCls =
  'w-full bg-white border border-slate-200 rounded-lg px-3 h-9 text-sm text-slate-800 outline-none focus:border-[#006666]';

export const EmployeePicker: React.FC<{
  value: string;
  onChange: (id: string) => void;
  employees: EmployeeOption[];
  loading: boolean;
  exclude?: string;
  id?: string;
}> = ({ value, onChange, employees, loading, exclude, id }) => (
  <select id={id} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} required>
    <option value="">{loading ? 'Loading employees' : employees.length ? 'Select employee' : 'No employees found'}</option>
    {employees
      .filter((e) => e._id !== exclude)
      .map((e) => (
        <option key={e._id} value={e._id}>
          {e.name}
          {e.code ? ` (${e.code})` : ''}
        </option>
      ))}
  </select>
);

export const RowAction: React.FC<{ onClick: () => void; children: React.ReactNode; tone?: 'ok' | 'bad' }> = ({
  onClick,
  children,
  tone = 'ok',
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-2 h-7 rounded-md border text-xs cursor-pointer transition-colors ${
      tone === 'ok'
        ? 'border-slate-200 text-slate-700 hover:bg-slate-50'
        : 'border-rose-200 text-rose-700 hover:bg-rose-50'
    }`}
  >
    {children}
  </button>
);
