import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, FileText, Plus, Search } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import { Button, Modal } from '../../components/common';
import { employeeDocumentService, type EmployeeDocItem } from '../../services/employeeDocumentService';
import { safeUrl } from '../../utils/safeUrl';

/** Travel documents are employee documents filed under this category. */
const TRAVEL_CATEGORY = 'Travel Document';
const TABS = ['All', 'Active', 'Pending', 'Expired'] as const;
type Tab = (typeof TABS)[number];

const inputCls =
  'w-full bg-white border border-slate-200 rounded-lg px-3 h-9 text-sm text-slate-800 outline-none focus:border-[#006666]';

const emptyForm = () => ({ title: '', employeeId: '', fileUrl: '', expiryDate: '', status: 'Pending' });

export const TravelDocumentsPage: React.FC = () => {
  const toast = useToast();
  const [docs, setDocs] = useState<EmployeeDocItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('All');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setDocs(await employeeDocumentService.getAll({ category: TRAVEL_CATEGORY }));
    } catch (err: any) {
      setError(err?.message || 'Could not load travel documents');
      setDocs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter(
      (d) =>
        (tab === 'All' || d.status === tab) &&
        (!q || [d.title, d.employeeId].some((v) => String(v || '').toLowerCase().includes(q))),
    );
  }, [docs, tab, search]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Give the document a name');
      return;
    }
    setSaving(true);
    try {
      await employeeDocumentService.create({
        title: form.title.trim(),
        category: TRAVEL_CATEGORY,
        employeeId: form.employeeId || undefined,
        fileUrl: form.fileUrl || undefined,
        expiryDate: form.expiryDate || undefined,
        status: form.status,
      });
      toast.success('Travel document added');
      setOpen(false);
      setForm(emptyForm());
      load();
    } catch (err: any) {
      toast.error(err?.message || 'Could not add the document');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-slate-900 m-0">Travel documents</h1>
          <p className="text-sm text-slate-500 m-0">Visas, permits and itineraries filed against employees</p>
        </div>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
          Add document
        </Button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex gap-2">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 h-8 rounded-lg text-[13px] transition-colors cursor-pointer ${
                tab === t ? 'bg-[#006666] text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search document or employee ID"
            aria-label="Search travel documents"
            className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 h-9 text-sm text-slate-800 outline-none focus:border-[#006666]"
          />
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">Loading</div>
      ) : error ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-rose-700">
          {error}
          <button type="button" onClick={load} className="ml-2 underline text-slate-700 cursor-pointer">
            Retry
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-1">
          <p className="text-sm text-slate-800 m-0">{docs.length ? 'No documents match' : 'No travel documents yet'}</p>
          {!docs.length && <p className="text-xs text-slate-500 m-0">Add a visa, permit or itinerary to start the list.</p>}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {rows.map((d) => (
            <div key={d.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex justify-between items-start gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-slate-400 shrink-0" />
                  <h3 className="text-sm font-medium text-slate-900 m-0 truncate">{d.title}</h3>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-md border border-slate-200 text-slate-600 shrink-0">{d.status}</span>
              </div>
              <dl className="text-xs text-slate-500 space-y-1 m-0">
                <div className="flex justify-between">
                  <dt>Employee</dt>
                  <dd className="m-0 font-mono text-slate-700">{d.employeeId || '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Expires</dt>
                  <dd className="m-0 font-mono text-slate-700">{d.expiryDate || '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Updated</dt>
                  <dd className="m-0 font-mono text-slate-700">{(d.updatedAt || d.createdAt || '').split('T')[0] || '—'}</dd>
                </div>
              </dl>
              {d.fileUrl && (
                <a
                  href={safeUrl(d.fileUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-[#006666] hover:underline"
                >
                  <Download className="h-3.5 w-3.5" />
                  Open file
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Add travel document">
        <form onSubmit={submit} className="space-y-4">
          <label className="block space-y-1">
            <span className="text-[13px] text-slate-600">Document name</span>
            <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-[13px] text-slate-600">Employee ID</span>
              <input className={inputCls} placeholder="EMP-001" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} />
            </label>
            <label className="block space-y-1">
              <span className="text-[13px] text-slate-600">Expiry date</span>
              <input type="date" className={inputCls} value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[13px] text-slate-600">File link</span>
            <input type="url" className={inputCls} value={form.fileUrl} onChange={(e) => setForm({ ...form, fileUrl: e.target.value })} />
          </label>
          <label className="block space-y-1">
            <span className="text-[13px] text-slate-600">Status</span>
            <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option>Pending</option>
              <option>Active</option>
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Add document
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default TravelDocumentsPage;
