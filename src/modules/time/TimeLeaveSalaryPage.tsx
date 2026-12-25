import React, { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import { timeService } from '../../services/timeService';
import { leaveService } from '../../services/leaveService';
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
  inputCls,
  money,
  useEmployeeOptions,
  useTimeRecords,
} from './components/TimeRecordsKit';

const emptyForm = () => ({ employeeId: '', leaveType: '', daysEncashing: '', dailyRate: '', reason: '' });

const NEXT_STEP: Record<string, { label: string; status: string } | undefined> = {
  Pending: { label: 'Approve', status: 'Approved for Payroll' },
  'Approved for Payroll': { label: 'Mark disbursed', status: 'Disbursed' },
};

export const TimeLeaveSalaryPage: React.FC = () => {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [leaveTypes, setLeaveTypes] = useState<string[]>([]);
  const { employees, loading: employeesLoading } = useEmployeeOptions();
  const { items, metrics, loading, error, reload } = useTimeRecords<any>(
    () => timeService.getLeaveSalaryRecords({ limit: 200 }),
    () => timeService.getLeaveSalaryMetrics(),
  );

  useEffect(() => {
    leaveService
      .getLeaveTypeConfigs()
      .then((types) => setLeaveTypes(types.map((t) => t.name).filter(Boolean)))
      .catch(() => setLeaveTypes([]));
  }, []);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((r) =>
      [r.employeeName, r.department, r.leaveType, r.status].some((v) => String(v || '').toLowerCase().includes(q)),
    );
  }, [items, search]);

  const days = Number(form.daysEncashing) || 0;
  const rate = Number(form.dailyRate) || 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employeeId || !form.leaveType || days < 1 || rate <= 0) {
      toast.error('Choose an employee and leave type, and enter days and a daily rate');
      return;
    }
    setSaving(true);
    try {
      await timeService.createLeaveSalary({
        employeeId: form.employeeId,
        leaveType: form.leaveType,
        daysEncashing: days,
        dailyRate: rate,
        reason: form.reason || undefined,
      });
      toast.success('Encashment request created');
      setOpen(false);
      setForm(emptyForm());
      reload();
    } catch (err: any) {
      toast.error(err?.message || 'Could not create the request');
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (id: string, status: string) => {
    try {
      await timeService.updateLeaveSalaryStatus(id, status);
      toast.success(`Marked ${status.toLowerCase()}`);
      reload();
    } catch (err: any) {
      toast.error(err?.message || 'Could not update status');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      <PageHeader
        title="Leave salary"
        description="Leave encashment requests, valuation and payroll disbursement"
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            New encashment
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Days requested for encashment" value={metrics ? metrics.totalEncashableDays : '—'} />
        <StatCard label="Total valuation" value={metrics ? metrics.totalEncashmentValuationText : '—'} />
        <StatCard label="Open requests" value={metrics ? metrics.activeApplicationsCount : '—'} note="Pending or approved for payroll" />
      </div>

      <TableCard
        title="Encashment requests"
        toolbar={<SearchBox value={search} onChange={setSearch} placeholder="Search employee or leave type" />}
        headers={['Employee', 'Department', 'Leave type', 'Days', 'Daily rate', 'Valuation', 'Status', '']}
        loading={loading}
        error={error}
        onRetry={reload}
        rowCount={rows.length}
        emptyText={search ? 'No requests match this search' : 'No encashment requests yet'}
      >
        {rows.map((r) => {
          const next = NEXT_STEP[r.status];
          return (
            <tr key={r._id} className="hover:bg-slate-50 transition-colors">
              <td className="py-3 px-4 text-slate-900">{r.employeeName}</td>
              <td className="py-3 px-4">{r.department || '—'}</td>
              <td className="py-3 px-4">{r.leaveType}</td>
              <td className="py-3 px-4 font-mono tabular-nums">{r.daysEncashing}</td>
              <td className="py-3 px-4 font-mono tabular-nums">{money(r.dailyRate)}</td>
              <td className="py-3 px-4 font-mono tabular-nums text-slate-900">{money(r.totalValuation)}</td>
              <td className="py-3 px-4">
                <StatusPill status={r.status} />
              </td>
              <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                {next && <RowAction onClick={() => setStatus(r._id, next.status)}>{next.label}</RowAction>}
                {r.status === 'Pending' && (
                  <RowAction tone="bad" onClick={() => setStatus(r._id, 'Rejected')}>
                    Reject
                  </RowAction>
                )}
              </td>
            </tr>
          );
        })}
      </TableCard>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="New encashment">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Employee">
            <EmployeePicker
              value={form.employeeId}
              onChange={(employeeId) => setForm({ ...form, employeeId })}
              employees={employees}
              loading={employeesLoading}
            />
          </Field>
          <Field label="Leave type">
            <select className={inputCls} value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })} required>
              <option value="">{leaveTypes.length ? 'Select leave type' : 'No leave types configured'}</option>
              {leaveTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Days to encash">
              <input type="number" min="1" step="1" className={inputCls} value={form.daysEncashing} onChange={(e) => setForm({ ...form, daysEncashing: e.target.value })} required />
            </Field>
            <Field label="Daily rate">
              <input type="number" min="0.01" step="0.01" className={inputCls} value={form.dailyRate} onChange={(e) => setForm({ ...form, dailyRate: e.target.value })} required />
            </Field>
          </div>
          <Field label="Reason">
            <input type="text" className={inputCls} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </Field>
          <div className="flex items-center justify-between pt-2">
            <span className="text-sm text-slate-500">
              Valuation <span className="font-mono tabular-nums text-slate-900">{money(days * rate)}</span>
            </span>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={saving}>
                Create request
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default TimeLeaveSalaryPage;
