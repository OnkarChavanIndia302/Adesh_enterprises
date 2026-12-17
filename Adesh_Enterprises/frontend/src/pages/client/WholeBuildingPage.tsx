import React, { useState } from 'react';
import { Building2, CheckCircle2, Layers } from 'lucide-react';
import { api } from '../../api/client';

export const WholeBuildingPage: React.FC = () => {
  const [form, setForm] = useState({
    contract_mode: 'With Material' as 'With Material' | 'Without Material',
    name: '',
    contact: '',
    site_location: '',
    area_sqft: '',
    budget_with_material: '',
    budget_without_material: '',
    building_type: 'Residential Bungalow / Villa',
    num_floors: '2',
    start_date: '',
    additional_requirements: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.post('/public/building-contracts', form);
      setSuccessMsg(res.data.message);
      setForm({
        contract_mode: 'With Material',
        name: '',
        contact: '',
        site_location: '',
        area_sqft: '',
        budget_with_material: '',
        budget_without_material: '',
        building_type: 'Residential Bungalow / Villa',
        num_floors: '2',
        start_date: '',
        additional_requirements: ''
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
          <span className="text-xs font-bold uppercase tracking-widest text-[#F28C28]">Turnkey Construction</span>
          <h1 className="mt-2 font-heading text-3xl font-extrabold sm:text-5xl">Whole Building Construction</h1>
          <p className="mt-3 max-w-2xl text-slate-300">
            Choose between our complete <strong>With Material</strong> turnkey package or <strong>Without Material</strong> labour-and-supervision contract.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        {/* Package Comparison Cards */}
        <div className="mb-10 grid gap-6 md:grid-cols-2">
          <div
            onClick={() => setForm({ ...form, contract_mode: 'With Material' })}
            className={`cursor-pointer rounded-2xl border-2 p-6 transition ${
              form.contract_mode === 'With Material'
                ? 'border-[#F28C28] bg-white shadow-lg'
                : 'border-slate-200 bg-white/70 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#F28C28]/15 px-3 py-1 text-xs font-bold text-[#F28C28]">Turnkey Package</span>
              <Building2 className="h-6 w-6 text-[#14283F]" />
            </div>
            <h3 className="mt-3 font-heading text-xl font-extrabold text-[#14283F]">With Material Contract</h3>
            <p className="mt-2 text-sm text-slate-600">
              Includes ISI-grade cement, Fe-550D TMT steel, bricks/blocks, river sand/M-sand, plumbing, electricals, flooring, painting, and complete site engineering.
            </p>
          </div>

          <div
            onClick={() => setForm({ ...form, contract_mode: 'Without Material' })}
            className={`cursor-pointer rounded-2xl border-2 p-6 transition ${
              form.contract_mode === 'Without Material'
                ? 'border-[#F28C28] bg-white shadow-lg'
                : 'border-slate-200 bg-white/70 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#14283F]/10 px-3 py-1 text-xs font-bold text-[#14283F]">Labour & Supervision</span>
              <Layers className="h-6 w-6 text-[#F28C28]" />
            </div>
            <h3 className="mt-3 font-heading text-xl font-extrabold text-[#14283F]">Without Material Contract</h3>
            <p className="mt-2 text-sm text-slate-600">
              You procure the raw materials while Adesh Enterprises provides shuttering, centering, skilled masons, bar benders, and full structural execution.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-10">
          <h2 className="font-heading text-2xl font-extrabold text-[#14283F]">Building Contract Proposal Form</h2>
          <p className="mt-1 text-sm text-slate-500">Provide your plot and construction specifications for an accurate BOQ estimate.</p>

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
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Contract Type *</label>
              <div className="grid grid-cols-2 gap-3">
                {(['With Material', 'Without Material'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setForm({ ...form, contract_mode: mode })}
                    className={`rounded-lg border py-3 text-sm font-bold transition ${
                      form.contract_mode === mode
                        ? 'border-[#F28C28] bg-[#F28C28] text-white'
                        : 'border-slate-300 bg-[#F4F6F8] text-[#14283F]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Full Name *</label>
              <input
                required
                type="text"
                className="input-field"
                placeholder="Owner / Client Name"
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
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Site Location *</label>
              <input
                required
                type="text"
                className="input-field"
                placeholder="Plot address, area, city"
                value={form.site_location}
                onChange={(e) => setForm({ ...form, site_location: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Area in Square Feet *</label>
              <input
                required
                type="number"
                min={100}
                className="input-field"
                placeholder="e.g. 2400"
                value={form.area_sqft}
                onChange={(e) => setForm({ ...form, area_sqft: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Budget With Material (₹)</label>
              <input
                type="number"
                className="input-field"
                placeholder="Estimated budget with material"
                value={form.budget_with_material}
                onChange={(e) => setForm({ ...form, budget_with_material: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Budget Without Material (₹)</label>
              <input
                type="number"
                className="input-field"
                placeholder="Estimated labour-only budget"
                value={form.budget_without_material}
                onChange={(e) => setForm({ ...form, budget_without_material: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Building Type *</label>
              <select
                className="input-field"
                value={form.building_type}
                onChange={(e) => setForm({ ...form, building_type: e.target.value })}
              >
                <option>Residential Bungalow / Villa</option>
                <option>Apartment / Multi-Storey Residential</option>
                <option>Commercial Complex / Office</option>
                <option>Industrial Shed / Warehouse</option>
                <option>Row House / Duplex</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Number of Floors *</label>
              <input
                required
                type="number"
                min={1}
                max={30}
                className="input-field"
                value={form.num_floors}
                onChange={(e) => setForm({ ...form, num_floors: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Expected Start Date *</label>
              <input
                required
                type="date"
                className="input-field"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Additional Requirements</label>
              <textarea
                rows={4}
                className="input-field"
                placeholder="Mention soil condition, architectural drawings availability, lift provision, parking, rainwater harvesting, etc."
                value={form.additional_requirements}
                onChange={(e) => setForm({ ...form, additional_requirements: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2">
              <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
                {submitting ? 'Submitting Proposal...' : 'Submit Building Construction Request'}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
};
