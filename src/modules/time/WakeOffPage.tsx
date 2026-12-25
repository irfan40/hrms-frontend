import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { timeService } from '../../services/timeService';
import { PageHeader, SearchBox, StatusPill, TableCard, useTimeRecords } from './components/TimeRecordsKit';

/** Wake off: days off earned by covering another employee's shift, from the replacement records. */
export const WakeOffPage: React.FC = () => {
  const { items, loading, error, reload } = useTimeRecords<any>(
    () => timeService.getReplacementRecords(),
    async () => null,
  );
  const [search, setSearch] = useState('');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((r) =>
      [r.substituteEmployeeName, r.originalEmployeeName, r.department].some((v) =>
        String(v || '').toLowerCase().includes(q),
      ),
    );
  }, [items, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Wake off"
        description="Days off earned for covering a colleague's shift"
        actions={
          <Link
            to="/time/replacement"
            className="px-4 h-9 inline-flex items-center bg-[#004848] hover:bg-[#006666] text-white text-sm font-medium rounded-lg transition-colors"
          >
            Record replacement
          </Link>
        }
      />
      <TableCard
        title="Earned days off"
        description={`${rows.length} record${rows.length === 1 ? '' : 's'}`}
        toolbar={<SearchBox value={search} onChange={setSearch} placeholder="Search employee or department" />}
        headers={['Employee', 'Covered for', 'Department', 'Shift date', 'Days earned', 'Status']}
        loading={loading}
        error={error}
        onRetry={reload}
        rowCount={rows.length}
        emptyText={search ? 'No records match this search' : 'No replacement shifts have been recorded yet'}
      >
        {rows.map((r) => (
          <tr key={r._id} className="hover:bg-slate-50">
            <td className="py-3 px-4 text-slate-900">{r.substituteEmployeeName || '—'}</td>
            <td className="py-3 px-4">{r.originalEmployeeName || '—'}</td>
            <td className="py-3 px-4">{r.department || '—'}</td>
            <td className="py-3 px-4 font-mono tabular-nums">{r.shiftDate}</td>
            <td className="py-3 px-4 font-mono tabular-nums">{r.daysEarned ?? 0}</td>
            <td className="py-3 px-4">
              <StatusPill status={r.status} />
            </td>
          </tr>
        ))}
      </TableCard>
    </div>
  );
};

export default WakeOffPage;
