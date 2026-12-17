import React, { useEffect, useRef, useState } from 'react';
import {
  UserCheck, Plus, Search, FileCheck2, ShieldCheck,
  Upload, ExternalLink, Trash2, Edit2, IdCard
} from 'lucide-react';
import { api } from '../../api/client';

interface MyLabourRecord {
  id: number;
  labour_code: string;
  source_type: 'Direct Entry' | 'Approved Registration';
  name: string;
  contact_number: string;
  experience_years: number;
  daily_wage: number;
  aadhaar_s3_key?: string;
  passbook_s3_key?: string;
  kyc_verified: number;
  status: 'Active' | 'On Leave' | 'Inactive';
  notes?: string;
}

const emptyForm = {
  name: '',
  contact_number: '',
  experience_years: '2',
  daily_wage: '750',
  kyc_verified: true,
  status: 'Active' as MyLabourRecord['status'],
  notes: ''
};

export const MyLaboursSection: React.FC = () => {
  const [labours, setLabours] = useState<MyLabourRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [s3Configured, setS3Configured] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [aadhaarFile, setAadhaarFile] = useState<File | null>(null);
  const [passbookFile, setPassbookFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const aadhaarInputRef = useRef<HTMLInputElement | null>(null);
  const passbookInputRef = useRef<HTMLInputElement | null>(null);

  const loadLabours = async (query = search) => {
    setLoading(true);
    try {
      const res = await api.get('/admin/my-labours', { params: { search: query } });
      setLabours(res.data?.data || []);
      setS3Configured(Boolean(res.data?.s3Configured));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLabours('');
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setAadhaarFile(null);
    setPassbookFile(null);
    if (aadhaarInputRef.current) aadhaarInputRef.current.value = '';
    if (passbookInputRef.current) passbookInputRef.current.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (aadhaarFile) fd.append('aadhaar_file', aadhaarFile);
      if (passbookFile) fd.append('passbook_file', passbookFile);

      if (editingId) {
        const res = await api.put(`/admin/my-labours/${editingId}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setFeedback(res.data?.message || 'Labour updated.');
      } else {
        const res = await api.post('/admin/my-labours', fd, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setFeedback(res.data?.message || 'Labour added to My Labours.');
      }
      resetForm();
      loadLabours();
    } catch (err: any) {
      setFeedback(err.response?.data?.message || 'Error saving labour record.');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (w: MyLabourRecord) => {
    setEditingId(w.id);
    setForm({
      name: w.name,
      contact_number: w.contact_number,
      experience_years: String(w.experience_years || 0),
      daily_wage: String(w.daily_wage || 750),
      kyc_verified: Boolean(w.kyc_verified),
      status: w.status || 'Active',
      notes: w.notes || ''
    });
    setAadhaarFile(null);
    setPassbookFile(null);
    if (aadhaarInputRef.current) aadhaarInputRef.current.value = '';
    if (passbookInputRef.current) passbookInputRef.current.value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDocument = async (worker: MyLabourRecord, docKind: 'aadhaar' | 'passbook') => {
    const res = await api.get(`/admin/my-labours/${worker.id}/kyc-urls`);
    const target = docKind === 'aadhaar' ? res.data?.aadhaar : res.data?.passbook;
    if (!target?.url) {
      alert(`No ${docKind === 'aadhaar' ? 'Identity Card' : 'Bank Passbook'} uploaded yet for ${worker.labour_code}.`);
      return;
    }
    if (target.storage === 's3') {
      window.open(target.url, '_blank', 'noopener,noreferrer');
    } else {
      const fileRes = await api.get(target.url.replace(/^\/api/, ''), { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(fileRes.data);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Remove this worker from My Labours?')) return;
    await api.delete(`/admin/my-labours/${id}`);
    loadLabours();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-extrabold tracking-tight bg-gradient-to-r from-blue-900 via-teal-700 to-rose-600 bg-clip-text text-transparent">My Labours &amp; S3 KYC Vault</h2>
          <p className="text-sm text-slate-500">
            Central master registry of all workers and their verified KYC documents (Identity Card &amp; Bank Passbook), indexed by unique <strong>Labour ID</strong>.
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${s3Configured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
          {s3Configured ? 'AWS S3 Private KYC Active' : 'Local KYC Fallback (Add AWS_S3_BUCKET for S3)'}
        </span>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          {feedback}
        </div>
      )}

      {/* Direct Labour + KYC Document Form */}
      <form onSubmit={handleSave} className="space-y-5 rounded-2xl border border-teal-200/80 border-t-4 border-t-teal-600 bg-gradient-to-br from-blue-50/40 via-white to-teal-50/40 p-6 shadow-md">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-base font-extrabold text-[#14283F]">
            {editingId ? 'Edit Labour & KYC Documents' : 'Add Labour Directly & Upload Verified KYC (Identity + Passbook)'}
          </h3>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs font-bold text-slate-500 hover:underline">
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Labour Name *</label>
            <input required className="input-field" placeholder="e.g. Onkar Chavan" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Mobile Number *</label>
            <input required className="input-field" placeholder="+91 98XXXXXXXX" value={form.contact_number} onChange={(e) => setForm({ ...form, contact_number: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Experience (Yrs)</label>
            <input type="number" min={0} className="input-field" value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Daily Wage (₹)</label>
            <input type="number" min={0} className="input-field" value={form.daily_wage} onChange={(e) => setForm({ ...form, daily_wage: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Identity Card File (S3 Upload)</label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-600 hover:border-[#F28C28]">
              <Upload className="h-4 w-4 text-[#F28C28]" />
              <span className="truncate">{aadhaarFile ? aadhaarFile.name : 'Choose Identity File'}</span>
              <input ref={aadhaarInputRef} type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setAadhaarFile(e.target.files?.[0] || null)} />
            </label>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Bank Passbook (S3 Upload)</label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-600 hover:border-[#F28C28]">
              <Upload className="h-4 w-4 text-[#F28C28]" />
              <span className="truncate">{passbookFile ? passbookFile.name : 'Choose Passbook File'}</span>
              <input ref={passbookInputRef} type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setPassbookFile(e.target.files?.[0] || null)} />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#14283F]">
            <input
              type="checkbox"
              checked={form.kyc_verified}
              onChange={(e) => setForm({ ...form, kyc_verified: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-[#F28C28]"
            />
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Manually Verified by Tushar Sir (Documents &amp; Passbook Checked)</span>
          </label>

          <button type="submit" disabled={submitting} className="btn-primary py-2.5 text-xs">
            <Plus className="h-4 w-4" />
            {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Add to My Labours'}
          </button>
        </div>
      </form>

      {/* Search by Labour ID or Name */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative min-w-[260px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            className="input-field pl-9 text-xs"
            placeholder="Search by Labour ID (e.g. LBR-1001) or worker name (e.g. Onkar Chavan)..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              loadLabours(e.target.value);
            }}
          />
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-[#14283F]">
          <UserCheck className="h-4 w-4 text-[#F28C28]" />
          <span>{labours.length} Workers in My Labours</span>
        </div>
      </div>

      {/* My Labours Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F4F6F8] text-xs font-bold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Labour ID</th>
              <th className="px-4 py-3">Worker &amp; Source</th>
              <th className="px-4 py-3">Experience &amp; Wage</th>
              <th className="px-4 py-3">KYC Status</th>
              <th className="px-4 py-3">S3 Documents</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 [&>tr:nth-child(even)]:bg-sky-50/40">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-xs text-slate-500">Loading My Labours...</td></tr>
            ) : labours.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-xs text-slate-500">No workers found in My Labours yet. Add one above or approve a Labour Registration.</td></tr>
            ) : (
              labours.map((w) => (
                <tr key={w.id}>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#14283F] px-2.5 py-1 font-mono text-xs font-bold text-white">
                      <IdCard className="h-3.5 w-3.5 text-[#F28C28]" />
                      {w.labour_code}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#14283F]">{w.name}</p>
                    <p className="text-xs text-slate-500">{w.contact_number} · {w.source_type}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-xs font-semibold text-[#14283F]">{w.experience_years || 0} Yrs Experience</p>
                    <p className="text-xs text-slate-500">₹{w.daily_wage}/day</p>
                  </td>
                  <td className="px-4 py-3">
                    {w.kyc_verified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                        <FileCheck2 className="h-3.5 w-3.5" /> Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                        Pending KYC
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => openDocument(w, 'aadhaar')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                          w.aadhaar_s3_key ? 'bg-blue-50 text-blue-700 hover:bg-blue-100' : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        ID Doc <ExternalLink className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openDocument(w, 'passbook')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                          w.passbook_s3_key ? 'bg-purple-50 text-purple-700 hover:bg-purple-100' : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        Passbook <ExternalLink className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => startEdit(w)} title="Edit worker & upload docs" className="mr-2 rounded-lg bg-slate-100 p-2 text-[#14283F] hover:bg-[#14283F] hover:text-white">
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(w.id)} title="Delete" className="rounded-lg bg-rose-50 p-2 text-rose-600 hover:bg-rose-600 hover:text-white">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
