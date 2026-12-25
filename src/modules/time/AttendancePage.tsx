import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { timeService } from '../../services/timeService';
import { getSession } from '../../services/apiClient';
import type { AttendanceRecord } from '../../types';
import { EmployeePicker, Field, TableCard, inputCls, useEmployeeOptions } from './components/TimeRecordsKit';

type Tab = 'my' | 'punch' | 'employee' | 'config';

const TABS: { id: Tab; label: string }[] = [
  { id: 'my', label: 'My records' },
  { id: 'punch', label: 'Punch in/out' },
  { id: 'employee', label: 'Employee records' },
  { id: 'config', label: 'Configuration' },
];

const RECORD_HEADERS = ['Employee', 'Date', 'Punch in', 'Punch in note', 'Punch out', 'Punch out note', 'Hours', 'Status'];

const CONFIG_ROWS = [
  { key: 'recordWorkingTime', label: 'Employee can change current time when punching in/out' },
  { key: 'canEditRecords', label: 'Employee can edit/delete own attendance records' },
  { key: 'supervisorCanEdit', label: 'Supervisor can add/edit/delete attendance records of subordinates' },
] as const;

type AttendanceConfig = Record<(typeof CONFIG_ROWS)[number]['key'], boolean>;

const today = () => new Date().toISOString().split('T')[0];
const nowTime = () => new Date().toTimeString().slice(0, 5);

const primaryBtn =
  'px-4 h-9 bg-[#004848] hover:bg-[#006666] disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer';

/** Loads attendance records for a filter. A null filter loads nothing. */
function useAttendance(filter: { employeeId?: string; employeeName?: string; date?: string } | null) {
  const [items, setItems] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = JSON.stringify(filter);

  const reload = useCallback(async () => {
    if (!filter) {
      setItems([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setItems(await timeService.getAttendanceRecords({ ...filter, limit: 200 }));
    } catch (err: any) {
      setError(err?.message || 'Could not load attendance records');
      setItems([]);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { items, loading, error, reload };
}

const RecordRows: React.FC<{ items: AttendanceRecord[] }> = ({ items }) => (
  <>
    {items.map((r) => (
      <tr key={r.id} className="hover:bg-slate-50">
        <td className="py-3 px-4 text-slate-900">{r.employeeName}</td>
        <td className="py-3 px-4 font-mono tabular-nums">{r.date}</td>
        <td className="py-3 px-4 font-mono tabular-nums">{r.punchIn}</td>
        <td className="py-3 px-4 text-slate-500">{r.punchInNote || '—'}</td>
        <td className="py-3 px-4 font-mono tabular-nums">{r.punchOut}</td>
        <td className="py-3 px-4 text-slate-500">{r.punchOutNote || '—'}</td>
        <td className="py-3 px-4 font-mono tabular-nums">{Number(r.durationHours || 0).toFixed(2)}</td>
        <td className="py-3 px-4">{r.status}</td>
      </tr>
    ))}
  </>
);

export const AttendancePage: React.FC = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<Tab>('my');
  const { employees, loading: employeesLoading } = useEmployeeOptions();

  // The signed-in user's employee record, matched by Mongo id or employee code.
  const sessionEmployeeId = getSession()?.user?.employeeId || '';
  const me = useMemo(
    () => employees.find((e) => sessionEmployeeId && (e._id === sessionEmployeeId || e.code === sessionEmployeeId)),
    [employees, sessionEmployeeId],
  );

  // My records
  const [myDate, setMyDate] = useState('');
  const mine = useAttendance(me ? { employeeId: me._id, date: myDate || undefined } : null);

  // Employee records
  const [searchName, setSearchName] = useState('');
  const [searchDate, setSearchDate] = useState('');
  const [appliedSearch, setAppliedSearch] = useState<{ employeeName?: string; date?: string }>({});
  const everyone = useAttendance(appliedSearch);

  // Punch in/out
  const [punchEmployee, setPunchEmployee] = useState('');
  const [punchDate, setPunchDate] = useState(today());
  const [punchTime, setPunchTime] = useState(nowTime());
  const [punchNote, setPunchNote] = useState('');
  const [status, setStatus] = useState<{ punchedIn: boolean; time?: string } | null>(null);
  const [punching, setPunching] = useState(false);

  useEffect(() => {
    if (!punchEmployee && me) setPunchEmployee(me._id);
  }, [me, punchEmployee]);

  const loadStatus = useCallback(async (id: string) => {
    if (!id) {
      setStatus(null);
      return;
    }
    try {
      setStatus(await timeService.getPunchStatus(id));
    } catch {
      setStatus(null);
    }
  }, []);

  useEffect(() => {
    loadStatus(punchEmployee);
  }, [punchEmployee, loadStatus]);

  const handlePunch = async () => {
    if (!punchEmployee) {
      toast.error('Select an employee');
      return;
    }
    setPunching(true);
    try {
      if (status?.punchedIn) {
        await timeService.punchOut(punchEmployee, punchNote, punchDate, punchTime);
        toast.success(`Punched out at ${punchTime}`);
      } else {
        await timeService.punchIn(punchEmployee, punchNote, punchDate, punchTime);
        toast.success(`Punched in at ${punchTime}`);
      }
      setPunchNote('');
      await loadStatus(punchEmployee);
      mine.reload();
      everyone.reload();
    } catch (err: any) {
      toast.error(err?.message || 'Could not record the punch');
    } finally {
      setPunching(false);
    }
  };

  // Configuration
  const [config, setConfig] = useState<AttendanceConfig>({
    recordWorkingTime: false,
    canEditRecords: false,
    supervisorCanEdit: false,
  });
  const [configLoading, setConfigLoading] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);

  useEffect(() => {
    timeService
      .getAttendanceConfig()
      .then((c) =>
        setConfig({
          recordWorkingTime: !!c?.recordWorkingTime,
          canEditRecords: !!c?.canEditRecords,
          supervisorCanEdit: !!c?.supervisorCanEdit,
        }),
      )
      .catch((err) => setConfigError(err?.message || 'Could not load configuration'))
      .finally(() => setConfigLoading(false));
  }, []);

  const saveConfig = async () => {
    setSavingConfig(true);
    try {
      await timeService.saveAttendanceConfig(config);
      toast.success('Attendance configuration saved');
    } catch (err: any) {
      toast.error(err?.message || 'Could not save configuration');
    } finally {
      setSavingConfig(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={activeTab === t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-4 h-9 rounded-lg text-sm border transition-colors cursor-pointer ${
              activeTab === t.id
                ? 'bg-[#004848]/5 text-[#004848] border-[#004848]/20 font-medium'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'my' &&
        (me || employeesLoading ? (
          <TableCard
            title="My attendance records"
            description={me ? `${me.name}${me.code ? ` · ${me.code}` : ''}` : undefined}
            toolbar={
              <div className="w-48">
                <input
                  type="date"
                  aria-label="Date"
                  value={myDate}
                  onChange={(e) => setMyDate(e.target.value)}
                  className={inputCls}
                />
              </div>
            }
            headers={RECORD_HEADERS}
            loading={employeesLoading || mine.loading}
            error={mine.error}
            onRetry={mine.reload}
            emptyText={myDate ? 'No attendance recorded on this date' : 'No attendance recorded yet'}
            rowCount={mine.items.length}
          >
            <RecordRows items={mine.items} />
          </TableCard>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
            Your account is not linked to an employee record, so there are no personal attendance records to show.
          </div>
        ))}

      {activeTab === 'punch' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 max-w-2xl">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-slate-900 m-0">{status?.punchedIn ? 'Punch out' : 'Punch in'}</h2>
            {status && (
              <span className="text-xs text-slate-500">
                {status.punchedIn ? `Punched in since ${status.time || '—'}` : 'Not punched in today'}
              </span>
            )}
          </div>
          <Field label="Employee">
            <EmployeePicker
              value={punchEmployee}
              onChange={setPunchEmployee}
              employees={employees}
              loading={employeesLoading}
            />
          </Field>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Date">
              <input type="date" value={punchDate} onChange={(e) => setPunchDate(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Time">
              <input type="time" value={punchTime} onChange={(e) => setPunchTime(e.target.value)} className={inputCls} />
            </Field>
          </div>
          <Field label="Note">
            <textarea
              rows={3}
              value={punchNote}
              onChange={(e) => setPunchNote(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg p-3 text-sm text-slate-800 outline-none focus:border-[#006666] resize-none"
            />
          </Field>
          <div className="flex justify-end">
            <button type="button" onClick={handlePunch} disabled={punching || !punchEmployee} className={primaryBtn}>
              {punching ? 'Saving' : status?.punchedIn ? 'Punch out' : 'Punch in'}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'employee' && (
        <TableCard
          title="Employee attendance records"
          description={`${everyone.items.length} record${everyone.items.length === 1 ? '' : 's'}`}
          toolbar={
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setAppliedSearch({ employeeName: searchName.trim() || undefined, date: searchDate || undefined });
              }}
            >
              <input
                type="text"
                aria-label="Employee name"
                placeholder="Employee name"
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                className={`${inputCls} w-48`}
              />
              <input
                type="date"
                aria-label="Date"
                value={searchDate}
                onChange={(e) => setSearchDate(e.target.value)}
                className={`${inputCls} w-40`}
              />
              <button type="submit" className={primaryBtn}>
                View
              </button>
            </form>
          }
          headers={RECORD_HEADERS}
          loading={everyone.loading}
          error={everyone.error}
          onRetry={everyone.reload}
          emptyText="No attendance records match this search"
          rowCount={everyone.items.length}
        >
          <RecordRows items={everyone.items} />
        </TableCard>
      )}

      {activeTab === 'config' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 max-w-2xl">
          <h2 className="text-sm font-medium text-slate-900 m-0">Attendance configuration</h2>
          {configLoading ? (
            <p className="text-sm text-slate-500 m-0">Loading</p>
          ) : configError ? (
            <p className="text-sm text-rose-700 m-0">{configError}</p>
          ) : (
            <>
              <div className="divide-y divide-slate-100">
                {CONFIG_ROWS.map((row) => (
                  <label key={row.key} className="flex items-center justify-between gap-4 py-3 cursor-pointer">
                    <span className="text-sm text-slate-700">{row.label}</span>
                    <input
                      type="checkbox"
                      checked={config[row.key]}
                      onChange={(e) => setConfig((c) => ({ ...c, [row.key]: e.target.checked }))}
                      className="h-4 w-4 accent-[#004848]"
                    />
                  </label>
                ))}
              </div>
              <div className="flex justify-end">
                <button type="button" onClick={saveConfig} disabled={savingConfig} className={primaryBtn}>
                  {savingConfig ? 'Saving' : 'Save'}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default AttendancePage;
