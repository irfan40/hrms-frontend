import { useEffect, useState } from 'react';
import adminService from '../services/adminService';
import leaveService from '../services/leaveService';

export interface Option {
  value: string;
  label: string;
}

/** Load a list once; on failure the list is simply empty (no invented fallbacks). */
function useLoaded<T>(load: () => Promise<T[]>): T[] {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    let alive = true;
    load()
      .then((list) => alive && setItems(Array.isArray(list) ? list : []))
      .catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return items;
}

const toOptions = (names: string[], placeholder?: string): Option[] => [
  ...(placeholder !== undefined ? [{ value: '', label: placeholder }] : []),
  ...Array.from(new Set(names.filter(Boolean))).map((n) => ({ value: n, label: n })),
];

/** Department names configured under Admin → Organization. */
export function useDepartmentNames(): string[] {
  const deps = useLoaded(() => adminService.getDepartments());
  return Array.from(new Set(deps.map((d) => d.name).filter(Boolean)));
}

export function useDepartmentOptions(placeholder?: string): Option[] {
  return toOptions(useDepartmentNames(), placeholder);
}

export function useLeaveTypeOptions(placeholder?: string): Option[] {
  const types = useLoaded(() => leaveService.getLeaveTypeConfigs());
  return toOptions(types.map((t) => t.name), placeholder);
}

export function useLocationOptions(placeholder?: string): Option[] {
  const locs = useLoaded(() => adminService.getLocations());
  return toOptions(locs.map((l: any) => l.name), placeholder);
}

export function useJobTitleOptions(placeholder?: string): Option[] {
  const titles = useLoaded(() => adminService.getJobTitles());
  return toOptions(titles.map((t: any) => t.title || t.name), placeholder);
}

/** Employment statuses configured under Admin → Job. */
export function useEmploymentStatusOptions(placeholder?: string): Option[] {
  const statuses = useLoaded(() => adminService.getEmpStatuses());
  return toOptions(statuses.map((s) => s.status), placeholder);
}

/** The current and previous leave periods, from the configured period start (calendar year if unset). */
export function useLeavePeriodOptions(placeholder?: string): Option[] {
  const [startMonth, setStartMonth] = useState<number | null>(null);
  useEffect(() => {
    leaveService
      .getLeavePeriodConfig()
      .then((cfg) => {
        const m = Number(cfg?.startMonth);
        const idx = Number.isFinite(m) && m >= 1 && m <= 12
          ? m - 1
          : new Date(`${cfg?.startMonth} 1, 2000`).getMonth();
        setStartMonth(Number.isFinite(idx) ? idx : 0);
      })
      .catch(() => setStartMonth(0));
  }, []);
  const m = startMonth ?? 0;
  const now = new Date();
  const currentStartYear = now.getMonth() >= m ? now.getFullYear() : now.getFullYear() - 1;
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const periods = [currentStartYear, currentStartYear - 1].map((y) => {
    const start = new Date(y, m, 1);
    const end = new Date(y + 1, m, 0);
    return `${fmt(start)} - ${fmt(end)}`;
  });
  return toOptions(periods, placeholder);
}
