import React from 'react';
import { Plus, Edit2, Trash2, Paperclip } from 'lucide-react';
import { useToast } from '../../../hooks/useToast';

export const ReportToTab: React.FC = () => {
  const toast = useToast();

  return (
    <div className="space-y-6">
      <h3 className="text-sm font-medium text-slate-900 m-0 border-b border-slate-50 pb-3">Report to</h3>
      
      {/* Card 1: Assigned Supervisors */}
      <div className="bg-slate-100 border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex justify-between items-center pb-1">
          <span className="text-xs font-medium text-slate-700">Assigned Supervisors</span>
          <button 
            onClick={() => toast.info("Add supervisor is not available yet")}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#006666] hover:bg-[#004848] text-white text-[11px] font-medium rounded-md shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
        <div className="text-[11px] font-medium text-slate-400">No Records Found</div>
        
        <div className="grid grid-cols-2 px-4 py-1 text-[11px] font-semibold text-slate-500">
          <span>Name</span>
          <span className="text-right">Reporting Method</span>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 py-4 px-4 text-center text-xs font-medium text-slate-400">
          No supervisors assigned.
        </div>
      </div>

      {/* Card 2: Assigned Subordinates */}
      <div className="bg-slate-100 border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex justify-between items-center pb-1">
          <span className="text-xs font-medium text-slate-700">Assigned Subordinates</span>
          <button 
            onClick={() => toast.info("Add subordinate is not available yet")}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#006666] hover:bg-[#004848] text-white text-[11px] font-medium rounded-md shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
        <div className="text-[11px] font-medium text-slate-400">No Records Found</div>
        
        <div className="grid grid-cols-2 px-4 py-1 text-[11px] font-semibold text-slate-500">
          <span>Name</span>
          <span className="text-right">Reporting Method</span>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 py-4 px-4 text-center text-xs font-medium text-slate-400">
          No subordinates assigned.
        </div>
      </div>

      {/* Attachments Card */}
      <div className="space-y-4">
        <div className="flex justify-between items-center bg-[#e2e4e7]/60 border border-slate-200 p-3 rounded-lg select-none">
          <span className="text-sm font-medium text-slate-850">Attachments</span>
          <button 
            onClick={() => toast.info("Add attachment is not available yet")}
            className="flex items-center gap-1 px-4 py-1.5 bg-[#006666] hover:bg-[#004848] text-white text-xs font-medium rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="text-[11px] font-medium text-slate-400">
            0 records
          </div>

          <div className="grid grid-cols-7 px-4 py-2 text-[11px] font-semibold text-slate-500 bg-slate-100/85 rounded-lg border border-slate-200">
            <span>File Name</span>
            <span>Description</span>
            <span>Size</span>
            <span>Type</span>
            <span>Date Added</span>
            <span>Added By</span>
            <span className="text-right">Action</span>
          </div>

          <div className="grid grid-cols-7 items-center bg-white border border-slate-200 rounded-lg py-3 px-4 shadow-sm text-xs font-medium text-slate-800">
            <span className="text-slate-700"></span>
            <span className="text-slate-400 font-semibold"></span>
            <span className="text-slate-400 font-semibold"></span>
            <span className="text-slate-400 font-semibold"></span>
            <span className="text-slate-400 font-semibold"></span>
            <span className="text-slate-400 font-semibold"></span>
            <div className="flex justify-end gap-3 text-slate-400 pr-1">
              <button className="hover:text-blue-600 p-0.5"><Edit2 className="h-3.5 w-3.5" /></button>
              <button className="hover:text-rose-600 p-0.5"><Trash2 className="h-3.5 w-3.5" /></button>
              <button className="hover:text-slate-600 p-0.5"><Paperclip className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportToTab;
