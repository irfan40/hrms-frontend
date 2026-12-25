import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { timeService } from '../../services/timeService';
import { PageHeader, SearchBox, StatusPill, TableCard, useTimeRecords } from './components/TimeRecordsKit';

/** Overtime pool: every logged overtime entry, read from the overtime records. */
export const TimePage: React.FC = () => {
  const { items, loading, error, reload } = useTimeRecords<any>(
    () => timeService.getOvertimeRecords(),
    async () => null,
  );
  const [search, setSearch] = useState('');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((r) =>
      [r.employeeName, r.department].some((v) => String(v || '').toLowerCase().includes(q)),
    );
  }, [items, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overtime pool"
        description="Employees with logged overtime"
        actions={
          <Link
            to="/time/overtime"
            className="px-4 h-9 inline-flex items-center bg-[#004848] hover:bg-[#006666] text-white text-sm font-medium rounded-lg transition-colors"
          >
            Log overtime
          </Link>
        }
      />
      <TableCard
        title="Overtime entries"
        description={`${rows.length} entr${rows.length === 1 ? 'y' : 'ies'}`}
        toolbar={<SearchBox value={search} onChange={setSearch} placeholder="Search employee or department" />}
        headers={['Employee', 'Department', 'Date', 'Hours', 'Multiplier', 'Status']}
        loading={loading}
        error={error}
        onRetry={reload}
        rowCount={rows.length}
        emptyText={search ? 'No entries match this search' : 'No overtime has been logged yet'}
      >
        {rows.map((r) => (
          <tr key={r._id} className="hover:bg-slate-50">
            <td className="py-3 px-4 text-slate-900">{r.employeeName}</td>
            <td className="py-3 px-4">{r.department || '—'}</td>
            <td className="py-3 px-4 font-mono tabular-nums">{r.date}</td>
            <td className="py-3 px-4 font-mono tabular-nums">{r.hours}</td>
            <td className="py-3 px-4 font-mono">{r.multiplier}</td>
            <td className="py-3 px-4">
              <StatusPill status={r.status} />
            </td>
          </tr>
        ))}
      </TableCard>
    </div>
  );
};

export default TimePage;
