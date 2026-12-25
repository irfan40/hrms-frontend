import React from 'react';
import { useMyEmployee, myEmployeeNotice } from '../useMyEmployee';

/** Job details are set by HR, so this tab shows them without editing. */
export const JobDetailsTab: React.FC = () => {
  const { state } = useMyEmployee();
  const notice = myEmployeeNotice(state);
  if (notice || state.status !== 'ready') {
    return <div className="bg-white border border-slate-200 rounded-xl p-6 text-xs text-slate-500">{notice}</div>;
  }

  const e = state.employee;
  const rows: Array<[string, string | undefined]> = [
    ['Job title', e.jobTitle],
    ['Department', e.department],
    ['Sub unit', e.subUnit],
    ['Location', e.location],
    ['Employment status', e.employmentStatus],
    ['Supervisor', e.supervisor],
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
      <div className="flex items-baseline justify-between border-b border-slate-100 pb-3">
        <h3 className="text-sm font-medium text-slate-900 m-0">Job details</h3>
        <span className="text-[11px] text-slate-400">Set by HR</span>
      </div>
      <dl className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 text-xs">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="mb-1 text-slate-500">{label}</dt>
            <dd className="m-0 text-slate-900">{value || '—'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

export default JobDetailsTab;
