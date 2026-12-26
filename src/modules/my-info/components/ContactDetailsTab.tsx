import React, { useEffect, useState } from 'react';
import { useToast } from '../../../hooks/useToast';
import { useMyEmployee, myEmployeeNotice } from '../useMyEmployee';

const inputClass =
  'w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 text-xs outline-none focus:border-[#006666] bg-white';

export const ContactDetailsTab: React.FC = () => {
  const toast = useToast();
  const { state, save } = useMyEmployee();
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (state.status === 'ready') setPhone(state.employee.phone || '');
  }, [state]);

  const notice = myEmployeeNotice(state);
  if (notice) {
    return <div className="bg-white border border-slate-200 rounded-xl p-6 text-xs text-slate-500">{notice}</div>;
  }

  const email = state.status === 'ready' ? state.employee.email : '';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await save({ phone: phone.trim() });
      toast.success('Contact details saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save contact details');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
        <h3 className="text-sm font-medium text-slate-900 border-b border-slate-100 pb-3">Contact details</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-medium text-slate-700">
          <div>
            <label htmlFor="cd-email" className="block mb-1.5">Work email</label>
            <input id="cd-email" type="email" disabled value={email} className={`${inputClass} bg-slate-50 text-slate-500`} />
            <p className="mt-1 text-[11px] text-slate-400">HR changes the work email</p>
          </div>
          <div>
            <label htmlFor="cd-phone" className="block mb-1.5">Phone</label>
            <input id="cd-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#006666] hover:bg-[#004848] disabled:opacity-60 text-white text-xs font-medium rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            {saving ? 'Saving' : 'Save details'}
          </button>
        </div>
      </div>
    </form>
  );
};

export default ContactDetailsTab;
