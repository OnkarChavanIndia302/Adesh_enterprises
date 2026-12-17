import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { api } from '../../api/client';

export const ContractWorkPage: React.FC = () => {
  const [form, setForm] = useState({
    name: '',
    contact: '',
    work_type: 'RCC Structure & Slab Work',
    site_location: '',
    estimated_budget: '',
    description: '',
    expected_start_date: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      const res = await api.post('/public/contract-work', form);
      setSuccessMsg(res.data.message);
      setForm({
        name: '',
        contact: '',
        work_type: 'RCC Structure & Slab Work',
        site_location: '',
        estimated_budget: '',
        description: '',
        expected_start_date: ''
      });
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="bg-[#14283F] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="text-xs font-bold uppercase tracking-widest text-[#F28C28]">Specialized Contracting</span>
          <h1 className="mt-2 font-heading text-3xl font-extrabold sm:text-5xl">Contract-Based Work</h1>
          <p className="mt-3 max-w-2xl text-slate-300">
            Fixed-scope civil, structural, waterproofing, flooring, plastering, and compound wall contracts executed on schedule.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-10">
          <h2 className="font-heading text-2xl font-extrabold text-[#14283F]">Submit Contract Work Request</h2>
          <p className="mt-1 text-sm text-slate-500">Share scope details and estimated budget to receive a formal quotation.</p>

          {successMsg && (
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Name *</label>
              <input
                required
                type="text"
                className="input-field"
                placeholder="Your full name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Contact Number *</label>
              <input
                required
                type="tel"
                className="input-field"
                placeholder="+91 98XXXXXXXX"
                value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Work Type *</label>
              <select
                className="input-field"
                value={form.work_type}
                onChange={(e) => setForm({ ...form, work_type: e.target.value })}
              >
                <option>RCC Structure & Slab Work</option>
                <option>Brickwork & Internal/External Plastering</option>
                <option>Terrace & Bathroom Waterproofing</option>
                <option>Vitrified Tiles & Granite Flooring</option>
                <option>Compound Wall & Gate Fabrication</option>
                <option>Plumbing & Drainage Line Contract</option>
                <option>POP & Gypsum False Ceiling</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Site Location *</label>
              <input
                required
                type="text"
                className="input-field"
                placeholder="Site address / city"
                value={form.site_location}
                onChange={(e) => setForm({ ...form, site_location: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Estimated Budget (₹) *</label>
              <input
                required
                type="number"
                className="input-field"
                placeholder="e.g. 350000"
                value={form.estimated_budget}
                onChange={(e) => setForm({ ...form, estimated_budget: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Expected Start Date *</label>
              <input
                required
                type="date"
                className="input-field"
                value={form.expected_start_date}
                onChange={(e) => setForm({ ...form, expected_start_date: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Work Description & Measurements *</label>
              <textarea
                required
                rows={4}
                className="input-field"
                placeholder="Describe total area, technical requirements, material preferences, etc."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2">
              <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
                {submitting ? 'Submitting...' : 'Submit Contract Work Request'}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
};
