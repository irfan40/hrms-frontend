import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { EntitlementTargetType } from '../../../types';
import leaveService from '../../../services/leaveService';
import { useToast } from '../../../hooks/useToast';
import { useLeaveTypeOptions, useLeavePeriodOptions } from '../../../hooks/useLookupOptions';
import { useEmployeeOptions } from '../../time/components/TimeRecordsKit';

interface AddEntitlementTabProps {
  onCancel: () => void;
  onSuccess: () => void;
}

export const AddEntitlementTab: React.FC<AddEntitlementTabProps> = ({ onCancel, onSuccess }) => {
  const LEAVE_TYPE_OPTIONS = useLeaveTypeOptions('Select Leave Type');
  const LEAVE_PERIOD_OPTIONS = useLeavePeriodOptions('Select Leave Period');
  const toast = useToast();
  const [targetType, setTargetType] = useState<EntitlementTargetType>('individual');
  // Entitlements are keyed by the employee's stored name, so pick from real employees rather than free text.
  const { employees, loading: employeesLoading } = useEmployeeOptions();
  const [employeeName, setEmployeeName] = useState('');
  const [leaveType, setLeaveType] = useState('');
  const [leavePeriod, setLeavePeriod] = useState('');
  const [entitlement, setEntitlement] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSave = async () => {
    if (!leaveType || !leavePeriod) {
      toast.error('Please select leave type and leave period.');
      return;
    }
    if (targetType === 'individual' && !employeeName.trim()) {
      toast.error('Enter the employee this entitlement is for.');
      return;
    }

    setIsSubmitting(true);
    try {
      await leaveService.addEntitlement({
        targetType,
        employeeName: employeeName.trim(),
        leaveType,
        leavePeriod,
        entitlement: Number(entitlement) || 0,
      });
      toast.success('Leave entitlement added successfully.');
      onSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add entitlement. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <h2 className="text-sm font-medium text-slate-900 m-0">Add Leave Entitlement</h2>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
        {/* Target Type Radio Group */}
        <div className="flex items-center gap-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="entitlement-target"
              checked={targetType === 'individual'}
              onChange={() => setTargetType('individual')}
              className="w-4 h-4 accent-[#006666]"
            />
            <span className="text-xs font-semibold text-slate-700">Individual Employee</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="entitlement-target"
              checked={targetType === 'multiple'}
              onChange={() => setTargetType('multiple')}
              className="w-4 h-4 accent-[#006666]"
            />
            <span className="text-xs font-semibold text-slate-700">Multiple Employees</span>
          </label>
        </div>

        {/* Form Fields Row 1 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-medium text-slate-700">
          <div>
            <label className="block mb-1.5" htmlFor="entitlement-employee">Employee Name</label>
            <select
              id="entitlement-employee"
              value={employeeName}
              onChange={(e) => setEmployeeName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-900 font-semibold text-xs outline-none focus:border-[#006666]"
            >
              <option value="">{employeesLoading ? 'Loading employees' : employees.length ? 'Select employee' : 'No employees found'}</option>
              {employees.map((e) => (
                <option key={e._id} value={e.name}>
                  {e.name}
                  {e.code ? ` (${e.code})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block mb-1.5">Leave Type</label>
            <div className="relative flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                className="w-full bg-transparent px-3 py-2.5 text-slate-900 outline-none appearance-none pr-9 text-xs font-semibold"
              >
                {LEAVE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <div className="absolute right-0 top-0 bottom-0 w-8 bg-slate-100 border-l border-slate-200 flex items-center justify-center pointer-events-none">
                <ChevronDown className="h-3.5 w-3.5 text-slate-800" />
              </div>
            </div>
          </div>
        </div>

        {/* Form Fields Row 2 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-medium text-slate-700">
          <div>
            <label className="block mb-1.5">Leave Period</label>
            <div className="relative flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
              <select
                value={leavePeriod}
                onChange={(e) => setLeavePeriod(e.target.value)}
                className="w-full bg-transparent px-3 py-2.5 text-slate-900 outline-none appearance-none pr-9 text-xs font-semibold"
              >
                {LEAVE_PERIOD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <div className="absolute right-0 top-0 bottom-0 w-8 bg-slate-100 border-l border-slate-200 flex items-center justify-center pointer-events-none">
                <ChevronDown className="h-3.5 w-3.5 text-slate-800" />
              </div>
            </div>
          </div>

          <div>
            <label className="block mb-1.5">Entitlement</label>
            <input
              type="number"
              value={entitlement}
              onChange={(e) => setEntitlement(e.target.value)}
              placeholder="0"
              min={0}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-900 font-semibold text-xs outline-none focus:border-[#006666]"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-2 border border-[#006666] text-[#006666] text-xs font-medium rounded-lg hover:bg-blue-50/50 transition-colors bg-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSubmitting}
            className="px-6 py-2 bg-[#006666] hover:bg-[#004848] text-white text-xs font-medium rounded-lg shadow-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddEntitlementTab;
