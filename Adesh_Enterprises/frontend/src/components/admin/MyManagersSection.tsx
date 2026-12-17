import React, { useEffect, useRef, useState } from 'react';
import { FileText, Plus, Trash2, Pencil, X } from 'lucide-react';
import { api } from '../../api/client';

interface ManagerRecord {
  id: number;
  manager_code?: string;
  name: string;
  contact_number?: string | null;
  experience_years?: number | null;
  address?: string | null;
  aadhaar_s3_key?: string | null;
  passbook_s3_key?: string | null;
}

export const MyManagersSection: React.FC = () => {
  const [managers, setManagers] = useState<ManagerRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const [name, setName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [experienceYears, setExperienceYears] = useState('1');
  const [address, setAddress] = useState('');
  const [aadhaarFile, setAadhaarFile] = useState<File | null>(null);
  const [passbookFile, setPassbookFile] = useState<File | null>(null);

  const aadhaarInputRef = useRef<HTMLInputElement | null>(null);
  const passbookInputRef = useRef<HTMLInputElement | null>(null);

  const clearFileInputs = () => {
    setAadhaarFile(null);
    setPassbookFile(null);
    if (aadhaarInputRef.current) aadhaarInputRef.current.value = '';
    if (passbookInputRef.current) passbookInputRef.current.value = '';
  };

  const loadManagers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/managers');
      setManagers(res.data?.data || []);
    } catch (_) {
      setManagers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadManagers();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setContactNumber('');
    setExperienceYears('1');
    setAddress('');
    setErrorMsg('');
    clearFileInputs();
  };

  const handleEdit = (m: ManagerRecord) => {
    setEditingId(m.id);
    setName(m.name || '');
    setContactNumber(m.contact_number || '');
    setExperienceYears(String(m.experience_years ?? 0));
    setAddress(m.address || '');
    setErrorMsg('');
    clearFileInputs();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setErrorMsg('');
    try {
      const fd = new FormData();
      fd.append('name', name.trim());
      fd.append('contact_number', contactNumber.trim());
      fd.append('experience_years', String(Number(experienceYears) || 0));
      fd.append('address', address.trim());
      if (aadhaarFile) fd.append('aadhaar_file', aadhaarFile);
      if (passbookFile) fd.append('passbook_file', passbookFile);

      if (editingId) {
        await api.put(`/admin/managers/${editingId}`, fd);
      } else {
        await api.post('/admin/managers', fd);
      }
      resetForm();
      await loadManagers();
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to save manager. Check backend logs.';
      setErrorMsg(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Remove this manager record?')) return;
    try {
      await api.delete(`/admin/managers/${id}`);
      await loadManagers();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Failed to delete manager.');
    }
  };

  const openDoc = async (managerId: number, type: 'aadhaar' | 'passbook') => {
    try {
      const res = await api.get(`/admin/managers/${managerId}/kyc-urls`);
      const doc = res.data?.[type];
      const url = doc?.url || doc;
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        alert(`${type === 'aadhaar' ? 'Aadhaar' : 'Passbook'} document not uploaded yet.`);
      }
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Unable to fetch document');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-extrabold tracking-tight bg-gradient-to-r from-blue-900 via-teal-700 to-rose-600 bg-clip-text text-transparent">My Managers</h2>
        <p className="text-sm text-slate-500">
          Manager details: name, mobile number, years of experience, address, and Aadhaar &amp; passbook documents.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-heading text-base font-bold text-[#14283F]">
            {editingId ? 'Edit Manager' : 'Add Manager'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Manager Name *</label>
            <input
              required
              type="text"
              placeholder="Enter manager name"
              className="input-field"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Mobile Number *</label>
            <input
              required
              type="tel"
              placeholder="+91 98XXXXXXXX"
              className="input-field"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Years of Experience *</label>
            <input
              required
              type="number"
              min="0"
              step="1"
              className="input-field"
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Address *</label>
            <input
              required
              type="text"
              placeholder="Full address"
              className="input-field"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Aadhaar Doc</label>
            <input
              ref={aadhaarInputRef}
              type="file"
              accept="image/*,application/pdf"
              className="input-field text-xs"
              onChange={(e) => setAadhaarFile(e.target.files?.[0] || null)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Passbook Doc</label>
            <input
              ref={passbookInputRef}
              type="file"
              accept="image/*,application/pdf"
              className="input-field text-xs"
              onChange={(e) => setPassbookFile(e.target.files?.[0] || null)}
            />
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary mt-5">
          <Plus className="h-4 w-4" />
          {saving ? 'Saving...' : editingId ? 'Update Manager' : 'Save Manager'}
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Manager Name</th>
              <th className="px-4 py-3">Mobile Number</th>
              <th className="px-4 py-3">Years of Experience</th>
              <th className="px-4 py-3">Address</th>
              <th className="px-4 py-3">Docs (Aadhaar &amp; Passbook)</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 [&>tr:nth-child(even)]:bg-sky-50/40">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                  Loading managers...
                </td>
              </tr>
            ) : managers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                  No manager records found.
                </td>
              </tr>
            ) : (
              managers.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-bold text-[#14283F]">{m.name}</td>
                  <td className="px-4 py-3 text-slate-700">{m.contact_number || '-'}</td>
                  <td className="px-4 py-3 text-slate-700">{m.experience_years ?? 0} yrs</td>
                  <td className="px-4 py-3 text-slate-700">{m.address || '-'}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {m.aadhaar_s3_key ? (
                        <button
                          type="button"
                          onClick={() => openDoc(m.id, 'aadhaar')}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <FileText className="h-3.5 w-3.5" /> Aadhaar
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">No Aadhaar</span>
                      )}
                      {m.passbook_s3_key ? (
                        <button
                          type="button"
                          onClick={() => openDoc(m.id, 'passbook')}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <FileText className="h-3.5 w-3.5" /> Passbook
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">No Passbook</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(m)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(m.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-600 hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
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
