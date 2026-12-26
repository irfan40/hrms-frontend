import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import { timeService } from '../../services/timeService';
import { Button, Modal } from '../../components/common';
import {
  EmployeePicker,
  Field,
  PageHeader,
  RowAction,
  SearchBox,
  StatCard,
  StatusPill,
  TableCard,
  currentUserName,
  inputCls,
  useEmployeeOptions,
  useTimeRecords,
} from './components/TimeRecordsKit';

const today = () => new Date().toISOString().split('T')[0];
const emptyForm = () => ({ originalEmployeeId: '', substituteEmployeeId: '', shiftDate: today(), shift: '', reason: '' });

export const TimeReplacementPage: React.FC = () => {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const { employees, loading: employeesLoading } = useEmployeeOptions();
  const { items, metrics, loading, error, reload } = useTimeRecords<any>(
    () => timeService.getReplacementRecords({ limit: 200 }),
    () => timeService.getReplacementMetrics(),
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((r) =>
      [r.originalEmployeeName, r.substituteEmployeeName, r.department, r.status].some((v) =>
        String(v || '').toLowerCase().includes(q),
      ),
    );
  }, [items, search]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.originalEmployeeId || !form.substituteEmployeeId) {
      toast.error('Choose both the absent employee and the substitute');
      return;
    }
    setSaving(true);
    try {
      await timeService.createReplacement({
        originalEmployeeId: form.originalEmployeeId,
        substituteEmployeeId: form.substituteEmployeeId,
        shiftDate: form.shiftDate,
        shift: form.shift || undefined,
        reason: form.reason || undefined,
      });
      toast.success('Replacement requested');
      setOpen(false);
      setForm(emptyForm());
      reload();
    } catch (err: any) {
      toast.error(err?.message || 'Could not request replacement');
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (id: string, status: 'Approved' | 'Rejected') => {
    try {
      await timeService.updateReplacementStatus(id, status, currentUserName());
      toast.success(`Replacement ${status.toLowerCase()}`);
      reload();
    } catch (err: any) {
      toast.error(err?.message || 'Could not update status');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      <PageHeader
        title="Replacement"
        description="Shift cover between employees, with manager sign-off"
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Request replacement
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Approved replacement shifts" value={metrics ? metrics.activeReplacementShifts : '—'} />
        <StatCard label="Pending sign-off" value={metrics ? metrics.pendingShiftSwaps : '—'} />
        <StatCard label="Approved share of requests" value={metrics ? metrics.rosterCoverageRate : '—'} />
      </div>

      <TableCard
        title="Replacement requests"
        toolbar={<SearchBox value={search} onChange={setSearch} placeholder="Search employee or department" />}
        headers={['Absent employee', 'Substitute', 'Department', 'Shift date', 'Shift', 'Reason', 'Status', '']}
        loading={loading}
        error={error}
        onRetry={reload}
        rowCount={rows.length}
        emptyText={search ? 'No requests match this search' : 'No replacement requests yet'}
      >
        {rows.map((r) => (
          <tr key={r._id} className="hover:bg-slate-50 transition-colors">
            <td className="py-3 px-4 text-slate-900">{r.originalEmployeeName || '—'}</td>
            <td className="py-3 px-4 text-slate-900">{r.substituteEmployeeName}</td>
            <td className="py-3 px-4">{r.department || '—'}</td>
            <td className="py-3 px-4 font-mono tabular-nums">{r.shiftDate}</td>
            <td className="py-3 px-4">{r.shift || '—'}</td>
            <td className="py-3 px-4">{r.reason || '—'}</td>
            <td className="py-3 px-4">
              <StatusPill status={r.status} />
            </td>
            <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
              {(r.status === 'Pending' || r.status === 'Pending Manager Sign-off') && (
                <>
                  <RowAction onClick={() => setStatus(r._id, 'Approved')}>Approve</RowAction>
                  <RowAction tone="bad" onClick={() => setStatus(r._id, 'Rejected')}>
                    Reject
                  </RowAction>
                </>
              )}
            </td>
          </tr>
        ))}
      </TableCard>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Request replacement">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Absent employee">
            <EmployeePicker
              value={form.originalEmployeeId}
              onChange={(originalEmployeeId) => setForm({ ...form, originalEmployeeId })}
              employees={employees}
              loading={employeesLoading}
              exclude={form.substituteEmployeeId}
            />
          </Field>
          <Field label="Substitute">
            <EmployeePicker
              value={form.substituteEmployeeId}
              onChange={(substituteEmployeeId) => setForm({ ...form, substituteEmployeeId })}
              employees={employees}
              loading={employeesLoading}
              exclude={form.originalEmployeeId}
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Shift date">
              <input type="date" className={inputCls} value={form.shiftDate} onChange={(e) => setForm({ ...form, shiftDate: e.target.value })} required />
            </Field>
            <Field label="Shift">
              <input type="text" className={inputCls} placeholder="e.g. 22:00–06:00" value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })} />
            </Field>
          </div>
          <Field label="Reason">
            <input type="text" className={inputCls} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Request replacement
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default TimeReplacementPage;
