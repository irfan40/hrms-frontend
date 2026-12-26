import React, { useState } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import { useToast } from '../../../hooks/useToast';
import { useSessionUser } from '../../../hooks/useSessionUser';
import { leaveService } from '../../../services/leaveService';
import type { LeaveRequest } from '../../../types/leave';

interface ApplyLeaveTabProps {
  onSuccess?: (request: LeaveRequest) => void;
}

export const ApplyLeaveTab: React.FC<ApplyLeaveTabProps> = ({ onSuccess }) => {
  const toast = useToast();
  const user = useSessionUser();
  const [submitting, setSubmitting] = useState(false);
  const [applyLeaveType, setApplyLeaveType] = useState('');
  const [applyFromDate, setApplyFromDate] = useState('');
  const [applyToDate, setApplyToDate] = useState('');
  const [applyReason, setApplyReason] = useState('');

  // Submitted as the signed-in user; the server works out the working days, balance and overlaps.
  const handleApply = async () => {
    if (!applyLeaveType || !applyFromDate || !applyToDate) {
      toast.error('Please fill in leave type and date range.');
      return;
    }
    if (applyToDate < applyFromDate) {
      toast.error('The end date is before the start date.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await leaveService.createRequest({
        employeeId: user?.employeeId,
        employeeName: user?.name || '',
        department: '',
        leaveType: applyLeaveType,
        fromDate: applyFromDate,
        toDate: applyToDate,
        numberOfDays: 0,
        comments: applyReason,
      } as Omit<LeaveRequest, 'id' | 'dateRequested' | 'status'> & { employeeId?: string });
      onSuccess?.(created);
      setApplyLeaveType('');
      setApplyFromDate('');
      setApplyToDate('');
      setApplyReason('');
      toast.success(`Leave request submitted (${created.numberOfDays} working day${created.numberOfDays === 1 ? '' : 's'}).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not submit the leave request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-medium text-slate-900 m-0">Apply Leave</h2>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-medium text-slate-700">
          <div>
            <label className="block mb-1.5">Leave Type</label>
            <div className="relative flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
              <select
                value={applyLeaveType}
                onChange={(e) => setApplyLeaveType(e.target.value)}
                className="w-full bg-transparent px-3 py-2.5 text-slate-900 outline-none appearance-none pr-9 text-xs font-semibold"
              >
                <option value="">Select Leave Type</option>
                <option value="Annual Leave">Annual Leave</option>
                <option value="Casual Leave">Casual Leave</option>
                <option value="Sick Leave">Sick Leave</option>
              </select>
              <div className="absolute right-0 top-0 bottom-0 w-8 bg-slate-100 border-l border-slate-200 flex items-center justify-center pointer-events-none">
                <ChevronDown className="h-3.5 w-3.5 text-slate-800" />
              </div>
            </div>
          </div>

          <div>
            <label className="block mb-1.5">Employee Name</label>
            <input
              type="text"
              disabled
              value={user?.name || user?.username || ''}
              readOnly
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-900 font-semibold text-xs outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs font-medium text-slate-700">
          <div>
            <label className="block mb-1.5">From Date</label>
            <div className="relative flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
              <input
                type="date"
                value={applyFromDate}
                onChange={(e) => setApplyFromDate(e.target.value)}
                className="w-full px-3 py-2 text-slate-900 outline-none text-xs font-semibold"
              />
              <div className="absolute right-3 pointer-events-none">
                <Calendar className="h-4 w-4 text-slate-400" />
              </div>
            </div>
          </div>

          <div>
            <label className="block mb-1.5">To Date</label>
            <div className="relative flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
              <input
                type="date"
                value={applyToDate}
                onChange={(e) => setApplyToDate(e.target.value)}
                className="w-full px-3 py-2 text-slate-900 outline-none text-xs font-semibold"
              />
              <div className="absolute right-3 pointer-events-none">
                <Calendar className="h-4 w-4 text-slate-400" />
              </div>
            </div>
          </div>

          <div>
            <label className="block mb-1.5">Signed in as</label>
            <input
              type="text"
              disabled
              value={user?.role || ''}
              readOnly
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-900 font-semibold text-xs outline-none"
            />
          </div>
        </div>

        <div className="text-xs font-medium text-slate-700">
          <label className="block mb-1.5">Reason</label>
          <textarea
            rows={5}
            value={applyReason}
            onChange={(e) => setApplyReason(e.target.value)}
            placeholder="Reason details..."
            className="w-full border border-slate-200 rounded-lg p-3 text-slate-900 font-semibold text-xs outline-none resize-none"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={handleApply}
            disabled={submitting}
            className="disabled:opacity-60 px-6 py-2.5 bg-[#006666] hover:bg-[#004848] text-white text-xs font-medium rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
};

export default ApplyLeaveTab;
