import React from 'react';
import { Plus } from 'lucide-react';
import { useToast } from '../../../hooks/useToast';

export const QualificationsTab: React.FC = () => {
  const toast = useToast();

  return (
    <div className="space-y-6">
      <h3 className="text-sm font-medium text-slate-900 m-0 border-b border-slate-50 pb-3">Qualifications</h3>
      
      {/* Work Experience */}
      <div className="bg-slate-100 border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex justify-between items-center pb-1">
          <span className="text-xs font-medium text-slate-700">Work Experience</span>
          <button onClick={() => toast.info("Add work experience is not available yet")} className="flex items-center gap-1 bg-[#006666] hover:bg-[#004848] text-white text-[11px] font-medium px-3 py-1.5 rounded-md">
            <Plus className="h-3 w-3" />
            <span>Add</span>
          </button>
        </div>
        <div className="text-[11px] font-medium text-slate-400">0 records</div>
        <div className="grid grid-cols-6 px-4 py-1 text-[11px] font-semibold text-slate-500">
          <span>Company</span>
          <span>Job Title</span>
          <span>From</span>
          <span>To</span>
          <span>Comment</span>
          <span className="text-right">Action</span>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 py-3.5 px-4 text-center text-xs font-medium text-slate-400">
          No work experience recorded.
        </div>
      </div>

      {/* Education */}
      <div className="bg-slate-100 border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex justify-between items-center pb-1">
          <span className="text-xs font-medium text-slate-700">Education</span>
          <button onClick={() => toast.info("Add education is not available yet")} className="flex items-center gap-1 bg-[#006666] hover:bg-[#004848] text-white text-[11px] font-medium px-3 py-1.5 rounded-md">
            <Plus className="h-3 w-3" />
            <span>Add</span>
          </button>
        </div>
        <div className="text-[11px] font-medium text-slate-400">0 records</div>
        <div className="grid grid-cols-6 px-4 py-1 text-[11px] font-semibold text-slate-500">
          <span>Level</span>
          <span>Institute</span>
          <span>Major/Specialization</span>
          <span>Year</span>
          <span>GPA/Score</span>
          <span className="text-right">Action</span>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 py-3.5 px-4 text-center text-xs font-medium text-slate-400">
          No education records found.
        </div>
      </div>

      {/* Skill */}
      <div className="bg-slate-100 border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex justify-between items-center pb-1">
          <span className="text-xs font-medium text-slate-700">Skill</span>
          <button onClick={() => toast.info("Add skill is not available yet")} className="flex items-center gap-1 bg-[#006666] hover:bg-[#004848] text-white text-[11px] font-medium px-3 py-1.5 rounded-md">
            <Plus className="h-3 w-3" />
            <span>Add</span>
          </button>
        </div>
        <div className="text-[11px] font-medium text-slate-400">0 records</div>
        <div className="grid grid-cols-3 px-4 py-1 text-[11px] font-semibold text-slate-500">
          <span>Skill</span>
          <span>Years of Experience</span>
          <span className="text-right">Action</span>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 py-3.5 px-4 text-center text-xs font-medium text-slate-400">
          No skill records configured.
        </div>
      </div>

      {/* Languages */}
      <div className="bg-slate-100 border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex justify-between items-center pb-1">
          <span className="text-xs font-medium text-slate-700">Languages</span>
          <button onClick={() => toast.info("Add language is not available yet")} className="flex items-center gap-1 bg-[#006666] hover:bg-[#004848] text-white text-[11px] font-medium px-3 py-1.5 rounded-md">
            <Plus className="h-3 w-3" />
            <span>Add</span>
          </button>
        </div>
        <div className="text-[11px] font-medium text-slate-400">0 records</div>
        <div className="grid grid-cols-5 px-4 py-1 text-[11px] font-semibold text-slate-500">
          <span>Language</span>
          <span>Fluency</span>
          <span>Competency</span>
          <span>Comments</span>
          <span className="text-right">Action</span>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 py-3.5 px-4 text-center text-xs font-medium text-slate-400">
          No language records configured.
        </div>
      </div>

      {/* License */}
      <div className="bg-slate-100 border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex justify-between items-center pb-1">
          <span className="text-xs font-medium text-slate-700">License</span>
          <button onClick={() => toast.info("Add license is not available yet")} className="flex items-center gap-1 bg-[#006666] hover:bg-[#004848] text-white text-[11px] font-medium px-3 py-1.5 rounded-md">
            <Plus className="h-3 w-3" />
            <span>Add</span>
          </button>
        </div>
        <div className="text-[11px] font-medium text-slate-400">0 records</div>
        <div className="grid grid-cols-4 px-4 py-1 text-[11px] font-semibold text-slate-500">
          <span>License Type</span>
          <span>Issued Date</span>
          <span>Expiry Date</span>
          <span className="text-right">Action</span>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 py-3.5 px-4 text-center text-xs font-medium text-slate-400">
          No licenses registered.
        </div>
      </div>

      {/* Attachments */}
      <div className="bg-slate-100 border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex justify-between items-center pb-1">
          <span className="text-xs font-medium text-slate-700">Attachments</span>
          <button onClick={() => toast.info("Add attachment is not available yet")} className="flex items-center gap-1 bg-[#006666] hover:bg-[#004848] text-white text-[11px] font-medium px-3 py-1.5 rounded-md">
            <Plus className="h-3 w-3" />
            <span>Add</span>
          </button>
        </div>
        <div className="text-[11px] font-medium text-slate-400">0 records</div>
        <div className="grid grid-cols-7 px-4 py-1 text-[11px] font-semibold text-slate-500">
          <span>File Name</span>
          <span className="col-span-2">Description</span>
          <span>Size</span>
          <span>Type</span>
          <span>Date Added</span>
          <span className="text-right">Actions</span>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 py-3.5 px-4 text-center text-xs font-medium text-slate-400">
          No qualification attachments.
        </div>
      </div>
    </div>
  );
};

export default QualificationsTab;
