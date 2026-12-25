import React, { useState } from 'react';
import { timeService } from '../../services/timeService';
import { useDepartmentOptions, useEmploymentStatusOptions, useJobTitleOptions } from '../../hooks/useLookupOptions';
import { Field, TableCard, inputCls } from './components/TimeRecordsKit';

type Tab = 'project' | 'employee' | 'summary';

const TABS: { id: Tab; label: string }[] = [
  { id: 'project', label: 'Project report' },
  { id: 'employee', label: 'Employee report' },
  { id: 'summary', label: 'Attendance summary' },
];

const primaryBtn =
  'px-4 h-9 bg-[#004848] hover:bg-[#006666] disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer';

const hours = (n: unknown) => Number(n || 0).toFixed(2);

/** Runs a report on demand and keeps its rows, loading and error state. */
function useReport<P, R>(run: (p: P) => Promise<any>, pick: (res: any) => R[]) {
  const [rows, setRows] = useState<R[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ran, setRan] = useState(false);

  const generate = async (params: P) => {
    setLoading(true);
    setError(null);
    try {
      setRows(pick(await run(params)) || []);
    } catch (err: any) {
      setError(err?.message || 'Could not generate the report');
      setRows([]);
    } finally {
      setLoading(false);
      setRan(true);
    }
  };

  return { rows, loading, error, ran, generate };
}

const ApprovedToggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void }> = ({ checked, onChange }) => (
  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[#004848]" />
    Only approved timesheets
  </label>
);

const Select: React.FC<{ value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }> = ({
  value,
  onChange,
  options,
}) => (
  <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
    {options.map((o) => (
      <option key={o.value} value={o.value}>
        {o.label}
      </option>
    ))}
  </select>
);

export const ReportPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('project');
  const jobTitles = useJobTitleOptions('Any job title');
  const subUnits = useDepartmentOptions('Any sub unit');
  const statuses = useEmploymentStatusOptions('Any status');

  // Project report
  const [proj, setProj] = useState({ projectName: '', fromDate: '', toDate: '', onlyApproved: true });
  const projectReport = useReport((p: typeof proj) => timeService.getProjectReport(p), (r) => r?.projects);

  // Employee report
  const [emp, setEmp] = useState({
    employeeName: '',
    projectName: '',
    activityName: '',
    fromDate: '',
    toDate: '',
    onlyApproved: true,
  });
  const employeeReport = useReport((p: typeof emp) => timeService.getEmployeeReport(p), (r) => r?.employees);

  // Attendance summary
  const [summ, setSumm] = useState({
    employeeName: '',
    jobTitle: '',
    subUnit: '',
    employmentStatus: '',
    fromDate: '',
    toDate: '',
  });
  const summaryReport = useReport((p: typeof summ) => timeService.getAttendanceSummaryReport(p), (r) => r?.summary);

  const dateRange = (value: { fromDate: string; toDate: string }, set: (v: { fromDate: string; toDate: string }) => void) => (
    <>
      <Field label="From">
        <input type="date" className={inputCls} value={value.fromDate} onChange={(e) => set({ ...value, fromDate: e.target.value })} />
      </Field>
      <Field label="To">
        <input type="date" className={inputCls} value={value.toDate} onChange={(e) => set({ ...value, toDate: e.target.value })} />
      </Field>
    </>
  );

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

      {activeTab === 'project' && (
        <>
          <form
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              projectReport.generate(proj);
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Project name">
                <input className={inputCls} value={proj.projectName} onChange={(e) => setProj({ ...proj, projectName: e.target.value })} />
              </Field>
              {dateRange(proj, (v) => setProj({ ...proj, ...v }))}
            </div>
            <div className="flex items-center justify-between">
              <ApprovedToggle checked={proj.onlyApproved} onChange={(v) => setProj({ ...proj, onlyApproved: v })} />
              <button type="submit" className={primaryBtn} disabled={projectReport.loading}>
                View
              </button>
            </div>
          </form>
          {projectReport.ran && (
            <TableCard
              title="Project report"
              description={`${projectReport.rows.length} project${projectReport.rows.length === 1 ? '' : 's'}`}
              headers={['Project', 'Total hours', 'Approved hours', 'Contributors', 'Entries']}
              loading={projectReport.loading}
              error={projectReport.error}
              emptyText="No time logged against projects for these filters"
              rowCount={projectReport.rows.length}
            >
              {projectReport.rows.map((p: any) => (
                <tr key={p.projectName} className="hover:bg-slate-50">
                  <td className="py-3 px-4 text-slate-900">{p.projectName || '—'}</td>
                  <td className="py-3 px-4 font-mono tabular-nums">{hours(p.totalHours)}</td>
                  <td className="py-3 px-4 font-mono tabular-nums">{hours(p.approvedHours)}</td>
                  <td className="py-3 px-4 font-mono tabular-nums">{p.contributorCount ?? 0}</td>
                  <td className="py-3 px-4 font-mono tabular-nums">{p.entriesCount ?? 0}</td>
                </tr>
              ))}
            </TableCard>
          )}
        </>
      )}

      {activeTab === 'employee' && (
        <>
          <form
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              employeeReport.generate(emp);
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Employee name">
                <input className={inputCls} value={emp.employeeName} onChange={(e) => setEmp({ ...emp, employeeName: e.target.value })} />
              </Field>
              <Field label="Project name">
                <input className={inputCls} value={emp.projectName} onChange={(e) => setEmp({ ...emp, projectName: e.target.value })} />
              </Field>
              <Field label="Activity name">
                <input className={inputCls} value={emp.activityName} onChange={(e) => setEmp({ ...emp, activityName: e.target.value })} />
              </Field>
              {dateRange(emp, (v) => setEmp({ ...emp, ...v }))}
            </div>
            <div className="flex items-center justify-between">
              <ApprovedToggle checked={emp.onlyApproved} onChange={(v) => setEmp({ ...emp, onlyApproved: v })} />
              <button type="submit" className={primaryBtn} disabled={employeeReport.loading}>
                View
              </button>
            </div>
          </form>
          {employeeReport.ran && (
            <TableCard
              title="Employee report"
              description={`${employeeReport.rows.length} employee${employeeReport.rows.length === 1 ? '' : 's'}`}
              headers={['Employee', 'Total hours', 'Approved hours', 'Projects', 'Timesheets']}
              loading={employeeReport.loading}
              error={employeeReport.error}
              emptyText="No timesheets match these filters"
              rowCount={employeeReport.rows.length}
            >
              {employeeReport.rows.map((r: any) => (
                <tr key={r.employeeName} className="hover:bg-slate-50">
                  <td className="py-3 px-4 text-slate-900">{r.employeeName || '—'}</td>
                  <td className="py-3 px-4 font-mono tabular-nums">{hours(r.totalHours)}</td>
                  <td className="py-3 px-4 font-mono tabular-nums">{hours(r.approvedHours)}</td>
                  <td className="py-3 px-4 text-slate-600">{(r.projects || []).join(', ') || '—'}</td>
                  <td className="py-3 px-4 font-mono tabular-nums">{r.timesheetCount ?? 0}</td>
                </tr>
              ))}
            </TableCard>
          )}
        </>
      )}

      {activeTab === 'summary' && (
        <>
          <form
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              summaryReport.generate(summ);
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Employee name">
                <input className={inputCls} value={summ.employeeName} onChange={(e) => setSumm({ ...summ, employeeName: e.target.value })} />
              </Field>
              <Field label="Job title">
                <Select value={summ.jobTitle} onChange={(v) => setSumm({ ...summ, jobTitle: v })} options={jobTitles} />
              </Field>
              <Field label="Sub unit">
                <Select value={summ.subUnit} onChange={(v) => setSumm({ ...summ, subUnit: v })} options={subUnits} />
              </Field>
              <Field label="Employment status">
                <Select value={summ.employmentStatus} onChange={(v) => setSumm({ ...summ, employmentStatus: v })} options={statuses} />
              </Field>
              {dateRange(summ, (v) => setSumm({ ...summ, ...v }))}
            </div>
            <div className="flex justify-end">
              <button type="submit" className={primaryBtn} disabled={summaryReport.loading}>
                View
              </button>
            </div>
          </form>
          {summaryReport.ran && (
            <TableCard
              title="Attendance summary"
              description={`${summaryReport.rows.length} employee${summaryReport.rows.length === 1 ? '' : 's'}`}
              headers={['Employee', 'Job title', 'Sub unit', 'Present', 'Absent', 'Late', 'Half days', 'Hours', 'Compliance']}
              loading={summaryReport.loading}
              error={summaryReport.error}
              emptyText="No employees match these filters"
              rowCount={summaryReport.rows.length}
            >
              {summaryReport.rows.map((r: any) => (
                <tr key={r.employeeId || r.employeeName} className="hover:bg-slate-50">
                  <td className="py-3 px-4 text-slate-900">{r.employeeName || '—'}</td>
                  <td className="py-3 px-4 text-slate-600">{r.jobTitle || '—'}</td>
                  <td className="py-3 px-4 text-slate-600">{r.subUnit || '—'}</td>
                  <td className="py-3 px-4 font-mono tabular-nums">{r.presentDays ?? 0}</td>
                  <td className="py-3 px-4 font-mono tabular-nums">{r.absentDays ?? 0}</td>
                  <td className="py-3 px-4 font-mono tabular-nums">{r.lateDays ?? 0}</td>
                  <td className="py-3 px-4 font-mono tabular-nums">{r.halfDays ?? 0}</td>
                  <td className="py-3 px-4 font-mono tabular-nums">{r.totalWorkingHours ?? '0.00'}</td>
                  <td className="py-3 px-4 font-mono tabular-nums">{r.complianceRate || '—'}</td>
                </tr>
              ))}
            </TableCard>
          )}
        </>
      )}
    </div>
  );
};

export default ReportPage;
