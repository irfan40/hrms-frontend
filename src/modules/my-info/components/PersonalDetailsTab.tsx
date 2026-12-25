import React, { useEffect, useState } from 'react';
import { useToast } from '../../../hooks/useToast';
import { useMyEmployee, myEmployeeNotice } from '../useMyEmployee';

const inputClass =
  'w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 text-xs outline-none focus:border-[#006666] bg-white';

const blank = {
  firstName: '',
  middleName: '',
  lastName: '',
  otherId: '',
  licenseNumber: '',
  licenseExpiry: '',
  nationality: '',
  maritalStatus: '',
  dob: '',
  gender: '',
  bloodType: '',
  customField: '',
};

type Form = typeof blank;

export const PersonalDetailsTab: React.FC = () => {
  const toast = useToast();
  const { state, save } = useMyEmployee();
  const [form, setForm] = useState<Form>(blank);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (state.status !== 'ready') return;
    const e = state.employee;
    setForm({
      firstName: e.firstName || '',
      middleName: e.middleName || '',
      lastName: e.lastName || '',
      otherId: e.otherId || '',
      licenseNumber: e.licenseNumber || '',
      licenseExpiry: e.licenseExpiry || '',
      nationality: e.nationality || '',
      maritalStatus: e.maritalStatus || '',
      dob: e.dob || '',
      gender: e.gender || '',
      bloodType: e.bloodType || '',
      customField: e.customField || '',
    });
  }, [state]);

  const notice = myEmployeeNotice(state);
  if (notice) {
    return <div className="bg-white border border-slate-200 rounded-xl p-6 text-xs text-slate-500">{notice}</div>;
  }

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) {
      toast.error('First and last name are required');
      return;
    }
    setSaving(true);
    try {

      await save(form);
      toast.success('Personal details saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save personal details');
    } finally {
      setSaving(false);
    }
  };

  const employeeCode = state.status === 'ready' ? state.employee.id : '';

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
        <h3 className="text-sm font-medium text-slate-900 border-b border-slate-100 pb-3">Personal details</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-medium text-slate-700">
          <div>
            <label htmlFor="pd-first" className="block mb-1.5">First name *</label>
            <input id="pd-first" type="text" required value={form.firstName} onChange={set('firstName')} className={inputClass} />
          </div>
          <div>
            <label htmlFor="pd-middle" className="block mb-1.5">Middle name</label>
            <input id="pd-middle" type="text" value={form.middleName} onChange={set('middleName')} className={inputClass} />
          </div>
          <div>
            <label htmlFor="pd-last" className="block mb-1.5">Last name *</label>
            <input id="pd-last" type="text" required value={form.lastName} onChange={set('lastName')} className={inputClass} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-medium text-slate-700">
          <div>
            <label htmlFor="pd-code" className="block mb-1.5">Employee ID</label>
            <input id="pd-code" type="text" disabled value={employeeCode} className={`${inputClass} bg-slate-50 text-slate-500 font-mono`} />
          </div>
          <div>
            <label htmlFor="pd-other" className="block mb-1.5">Other ID</label>
            <input id="pd-other" type="text" value={form.otherId} onChange={set('otherId')} className={inputClass} />
          </div>
          <div>
            <label htmlFor="pd-license" className="block mb-1.5">Driver's license number</label>
            <input id="pd-license" type="text" value={form.licenseNumber} onChange={set('licenseNumber')} className={inputClass} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-medium text-slate-700">
          <div>
            <label htmlFor="pd-expiry" className="block mb-1.5">License expiry date</label>
            <input id="pd-expiry" type="date" value={form.licenseExpiry} onChange={set('licenseExpiry')} className={inputClass} />
          </div>
          <div>
            <label htmlFor="pd-nationality" className="block mb-1.5">Nationality</label>
            <input id="pd-nationality" type="text" value={form.nationality} onChange={set('nationality')} className={inputClass} />
          </div>
          <div>
            <label htmlFor="pd-marital" className="block mb-1.5">Marital status</label>
            <select id="pd-marital" value={form.maritalStatus} onChange={set('maritalStatus')} className={inputClass}>
              <option value="">Not set</option>
              <option value="Single">Single</option>
              <option value="Married">Married</option>
              <option value="Divorced">Divorced</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-medium text-slate-700">
          <div>
            <label htmlFor="pd-dob" className="block mb-1.5">Date of birth</label>
            <input id="pd-dob" type="date" value={form.dob} onChange={set('dob')} className={inputClass} />
          </div>
          <div>
            <label htmlFor="pd-gender" className="block mb-1.5">Gender</label>
            <select id="pd-gender" value={form.gender} onChange={set('gender')} className={inputClass}>
              <option value="">Not set</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-4">
          <h4 className="text-xs font-medium text-slate-500">Custom fields</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-medium text-slate-700">
            <div>
              <label htmlFor="pd-blood" className="block mb-1.5">Blood type</label>
              <input id="pd-blood" type="text" value={form.bloodType} onChange={set('bloodType')} className={inputClass} />
            </div>
            <div>
              <label htmlFor="pd-custom" className="block mb-1.5">Custom field</label>
              <input id="pd-custom" type="text" value={form.customField} onChange={set('customField')} className={inputClass} />
            </div>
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

export default PersonalDetailsTab;
