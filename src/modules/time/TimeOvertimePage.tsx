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
  money,
  useEmployeeOptions,
  useTimeRecords,
} from './components/TimeRecordsKit';

const MULTIPLIERS = ['1.5x', '2.0x', '2.5x', '3.0x'];
const today = () => new Date().toISOString().split('T')[0];

export const TimeOvertimePage: React.FC = () => {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ employeeId: '', date: today(), hours: '', multiplier: '1.5x', hourlyRate: '', reason: '' });
  const { employees, loading: employeesLoading } = useEmployeeOptions();
  const { items, metrics, loading, error, reload } = useTimeRecords<any>(
    () => timeService.getOvertimeRecords({ limit: 200 }),
    () => timeService.getOvertimeMetrics(),
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((r) =>
      [r.employeeName, r.department, r.status].some((v) => String(v || '').toLowerCase().includes(q)),
    );
  }, [items, search]);

  const hours = Number(form.hours) || 0;
  const rate = Number(form.hourlyRate) || 0;
  const preview = hours * rate * (parseFloat(form.multiplier) || 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employeeId || hours <= 0 || rate <= 0) {
      toast.error('Choose an employee and enter hours and an hourly rate');
      return;
    }
    setSaving(true);
    try {
      await timeService.createOvertime({
        employeeId: form.employeeId,
        date: form.date,
        hours,
        multiplier: form.multiplier,
        hourlyRate: rate,
        reason: form.reason || undefined,
      });
      toast.success('Overtime request logged');
      setOpen(false);
      setForm({ employeeId: '', date: today(), hours: '', multiplier: '1.5x', hourlyRate: '', reason: '' });
      reload();
    } catch (err: any) {
      toast.error(err?.message || 'Could not log overtime');
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (id: string, status: 'Approved' | 'Rejected') => {
    try {
      await timeService.updateOvertimeStatus(id, status, currentUserName());
      toast.success(`Overtime ${status.toLowerCase()}`);
      reload();
    } catch (err: any) {
      toast.error(err?.message || 'Could not update status');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      <PageHeader
        title="Overtime"
        description="Logged overtime hours, multiplier rates and manager sign-off"
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Log overtime
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Approved overtime hours" value={metrics ? metrics.totalOtHoursText : '—'} />
        <StatCard label="Pending approvals" value={metrics ? metrics.pendingApprovalsCount : '—'} />
        <StatCard label="Approved payout" value={metrics ? metrics.totalPayoutValuationText : '—'} />
      </div>

      <TableCard
        title="Overtime requests"
        toolbar={<SearchBox value={search} onChange={setSearch} placeholder="Search employee or department" />}
        headers={['Employee', 'Department', 'Date', 'Hours', 'Multiplier', 'Hourly rate', 'Pay', 'Status', '']}
        loading={loading}
        error={error}
        onRetry={reload}
        rowCount={rows.length}
        emptyText={search ? 'No requests match this search' : 'No overtime has been logged yet'}
      >
        {rows.map((r) => (
          <tr key={r._id} className="hover:bg-slate-50 transition-colors">
            <td className="py-3 px-4 text-slate-900">{r.employeeName}</td>
            <td className="py-3 px-4">{r.department || '—'}</td>
            <td className="py-3 px-4 font-mono tabular-nums">{r.date}</td>
            <td className="py-3 px-4 font-mono tabular-nums">{r.hours}</td>
            <td className="py-3 px-4 font-mono">{r.multiplier}</td>
            <td className="py-3 px-4 font-mono tabular-nums">{money(r.hourlyRate)}</td>
            <td className="py-3 px-4 font-mono tabular-nums text-slate-900">{money(r.amount)}</td>
            <td className="py-3 px-4">
              <StatusPill status={r.status} />
            </td>
            <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
              {(r.status === 'Pending' || r.status === 'Pending Approval') && (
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

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Log overtime">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Employee">
            <EmployeePicker
              value={form.employeeId}
              onChange={(employeeId) => setForm({ ...form, employeeId })}
              employees={employees}
              loading={employeesLoading}
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Date">
              <input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </Field>
            <Field label="Hours">
              <input type="number" min="0.5" max="24" step="0.5" className={inputCls} value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} required />
            </Field>
            <Field label="Multiplier">
              <select className={inputCls} value={form.multiplier} onChange={(e) => setForm({ ...form, multiplier: e.target.value })}>
                {MULTIPLIERS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Hourly rate">
              <input type="number" min="0.01" step="0.01" className={inputCls} value={form.hourlyRate} onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })} required />
            </Field>
          </div>
          <Field label="Reason">
            <input type="text" className={inputCls} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </Field>
          <div className="flex items-center justify-between pt-2">
            <span className="text-sm text-slate-500">
              Pay <span className="font-mono tabular-nums text-slate-900">{money(preview)}</span>
            </span>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={saving}>
                Log overtime
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default TimeOvertimePage;
