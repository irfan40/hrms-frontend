import React, { useMemo, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import { timeService } from '../../services/timeService';
import { Button } from '../../components/common';
import { PageHeader, SearchBox, StatCard, StatusPill, TableCard, money, useTimeRecords } from './components/TimeRecordsKit';

const thisMonth = () => new Date().toISOString().slice(0, 7);

function downloadCsv(rows: Record<string, unknown>[], filename: string) {
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const TimePayrollPage: React.FC = () => {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState(thisMonth);
  const [busy, setBusy] = useState<'calc' | 'export' | null>(null);
  const { items, metrics, loading, error, reload } = useTimeRecords<any>(
    () => timeService.getTimePayrollRecords({ limit: 500 }),
    () => timeService.getTimePayrollSummary(),
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const inMonth = items.filter((r) => !month || !r.month || r.month === month);
    if (!q) return inMonth;
    return inMonth.filter((r) => [r.name, r.dept, r.status].some((v) => String(v || '').toLowerCase().includes(q)));
  }, [items, search, month]);

  const recalculate = async () => {
    setBusy('calc');
    try {
      const res: any = await timeService.calculateTimePayroll(month);
      toast.success(`Calculated ${res?.processed ?? 0} records for ${month}`);
      reload();
    } catch (err: any) {
      toast.error(err?.message || 'Could not calculate time payroll');
    } finally {
      setBusy(null);
    }
  };

  const exportFeed = async () => {
    setBusy('export');
    try {
      const feed = await timeService.exportTimePayrollFeed(month);
      if (!Array.isArray(feed) || feed.length === 0) {
        toast.info(`No time payroll records for ${month}`);
        return;
      }
      downloadCsv(feed, `time-payroll-${month}.csv`);
    } catch (err: any) {
      toast.error(err?.message || 'Could not export the feed');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      <PageHeader
        title="Time payroll"
        description="Attendance-linked payroll adjustments: days present, overtime, allowances and deductions"
        actions={
          <>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              aria-label="Payroll month"
              className="bg-white border border-slate-200 rounded-lg px-3 h-9 text-sm text-slate-800 outline-none focus:border-[#006666]"
            />
            <Button variant="secondary" icon={<Download className="h-4 w-4" />} isLoading={busy === 'export'} onClick={exportFeed}>
              Export CSV
            </Button>
            <Button icon={<RefreshCw className="h-4 w-4" />} isLoading={busy === 'calc'} onClick={recalculate}>
              Calculate month
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Payable hours logged" value={metrics ? metrics.totalPayableHoursLoggedText : '—'} note={metrics?.complianceRate} />
        <StatCard label="Shift allowance" value={metrics ? metrics.shiftDifferentialAllowanceText : '—'} />
        <StatCard label="Unpaid leave deductions" value={metrics ? metrics.unpaidLopDeductionsText : '—'} />
      </div>

      <TableCard
        title={`Records for ${month}`}
        toolbar={<SearchBox value={search} onChange={setSearch} placeholder="Search employee or department" />}
        headers={['Record', 'Employee', 'Department', 'Days present', 'Paid leave', 'Overtime', 'Shift allowance', 'Net adjustment', 'Status']}
        loading={loading}
        error={error}
        onRetry={reload}
        rowCount={rows.length}
        emptyText={search ? 'No records match this search' : `No records for ${month}. Calculate the month to build them from attendance and approved overtime.`}
      >
        {rows.map((r) => (
          <tr key={r._id || r.recordId} className="hover:bg-slate-50 transition-colors">
            <td className="py-3 px-4 font-mono text-slate-500">{r.recordId}</td>
            <td className="py-3 px-4 text-slate-900">{r.name}</td>
            <td className="py-3 px-4">{r.dept || '—'}</td>
            <td className="py-3 px-4 font-mono tabular-nums">{r.daysPresent}</td>
            <td className="py-3 px-4 font-mono tabular-nums">{r.paidLeave ?? 0}</td>
            <td className="py-3 px-4 font-mono tabular-nums">{money(r.overtimeAmount)}</td>
            <td className="py-3 px-4 font-mono tabular-nums">{money(r.shiftAllowanceAmount)}</td>
            <td className="py-3 px-4 font-mono tabular-nums text-slate-900">{r.netAdjustment || money(r.netAdjustmentAmount)}</td>
            <td className="py-3 px-4">
              <StatusPill status={r.status} />
            </td>
          </tr>
        ))}
      </TableCard>
    </div>
  );
};

export default TimePayrollPage;
