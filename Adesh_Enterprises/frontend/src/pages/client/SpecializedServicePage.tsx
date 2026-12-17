import React, { useState } from 'react';
import { CheckCircle2, Paintbrush, Lightbulb, Cctv, Wrench } from 'lucide-react';
import { api } from '../../api/client';

interface ServiceConfig {
  category: 'Home Painting' | 'Light Fitting' | 'CCTV Camera Installation' | 'Home Renovation';
  badge: string;
  title: string;
  subtitle: string;
  areaLabel: string;
  areaPlaceholder: string;
  highlights: string[];
}

const CONFIGS: Record<ServiceConfig['category'], ServiceConfig> = {
  'Home Painting': {
    category: 'Home Painting',
    badge: 'Interior & Exterior Finishes',
    title: 'Home Painting Services',
    subtitle: 'Asian Paints / Berger certified applicators for smooth wall putty, royal emulsions, textures, and exterior weather-shield.',
    areaLabel: 'Paintable Area (Sq.Ft) / BHK',
    areaPlaceholder: 'e.g. 3 BHK or 1800 Sq.Ft',
    highlights: ['Dust-Free Mechanized Sanding', '2-Coat Putty + Primer + Emulsion', 'Crack Filling & Damp Proofing', 'Furniture Masking & Post-Clean']
  },
  'Light Fitting': {
    category: 'Light Fitting',
    badge: 'Electrical & Architectural Lighting',
    title: 'Light Fitting & Electrical Work',
    subtitle: 'Safe, load-balanced concealed wiring, modular switches, COB spotlights, LED strip profiles, and decorative chandeliers.',
    areaLabel: 'Number of Light Points / Rooms',
    areaPlaceholder: 'e.g. 25 Light Points + 2 DB Panels',
    highlights: ['Fire-Retardant Copper Wiring', 'False Ceiling Profile & COB Lights', 'ELCB / MCB Surge Protection', 'Inverter & Smart Switch Integration']
  },
  'CCTV Camera Installation': {
    category: 'CCTV Camera Installation',
    badge: 'Smart Security & Surveillance',
    title: 'CCTV Camera Installation',
    subtitle: 'High-definition IP & Analog night-vision surveillance grids with NVR storage and instant smartphone remote monitoring.',
    areaLabel: 'Number of Cameras Required',
    areaPlaceholder: 'e.g. 8 Dome + 4 Bullet Cameras',
    highlights: ['ColorVu Night Vision Cameras', 'Structured CAT6 / Coaxial Cabling', 'Mobile App Live View Setup', '1-Year On-Site Maintenance Support']
  },
  'Home Renovation': {
    category: 'Home Renovation',
    badge: 'Complete Remodeling & Makeovers',
    title: 'Home Renovation Services',
    subtitle: 'Upgrade kitchens, bathrooms, flooring, false ceilings, and structural layouts with zero hassle.',
    areaLabel: 'Renovation Area (Sq.Ft) / Scope',
    areaPlaceholder: 'e.g. Full 2BHK Makeover (1100 Sq.Ft)',
    highlights: ['Modular Kitchen Civil & Granite Work', 'Bathroom Waterproofing & Designer Tiles', 'Flooring Replacement & POP Ceilings', 'Single-Point Project Supervisor']
  }
};

export const SpecializedServicePage: React.FC<{ category: ServiceConfig['category'] }> = ({ category }) => {
  const cfg = CONFIGS[category];
  const [form, setForm] = useState({
    customer_name: '',
    contact_number: '',
    site_location: '',
    property_type: 'Residential Flat / Apartment',
    area_or_units: '',
    estimated_budget: '',
    preferred_date: '',
    details: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const Icon =
    category === 'Home Painting'
      ? Paintbrush
      : category === 'Light Fitting'
      ? Lightbulb
      : category === 'CCTV Camera Installation'
      ? Cctv
      : Wrench;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      const res = await api.post('/public/service-requests', {
        service_category: category,
        ...form
      });
      setSuccessMsg(res.data.message);
      setForm({
        customer_name: '',
        contact_number: '',
        site_location: '',
        property_type: 'Residential Flat / Apartment',
        area_or_units: '',
        estimated_budget: '',
        preferred_date: '',
        details: ''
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
          <span className="text-xs font-bold uppercase tracking-widest text-[#F28C28]">{cfg.badge}</span>
          <h1 className="mt-2 font-heading text-3xl font-extrabold sm:text-5xl">{cfg.title}</h1>
          <p className="mt-3 max-w-2xl text-slate-300">{cfg.subtitle}</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-3">
          {/* Highlights Sidebar */}
          <div className="rounded-2xl bg-[#14283F] p-7 text-white lg:col-span-1">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F28C28] text-white">
              <Icon className="h-6 w-6" />
            </div>
            <h3 className="mt-5 font-heading text-xl font-bold">What's Included</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-200">
              {cfg.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F28C28]" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 rounded-xl bg-white/10 p-4 text-xs text-slate-300">
              <p className="font-bold text-white">Free Site Measurement</p>
              <p className="mt-1">Our technical team visits your property to take exact measurements before issuing a final quotation.</p>
            </div>
          </div>

          {/* Request Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-9 lg:col-span-2">
            <h2 className="font-heading text-2xl font-extrabold text-[#14283F]">Request {cfg.title}</h2>
            <p className="mt-1 text-sm text-slate-500">Fill out your requirements and we will get back with a detailed estimate.</p>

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
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Customer Name *</label>
                <input
                  required
                  type="text"
                  className="input-field"
                  placeholder="Your full name"
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Contact Number *</label>
                <input
                  required
                  type="tel"
                  className="input-field"
                  placeholder="+91 98XXXXXXXX"
                  value={form.contact_number}
                  onChange={(e) => setForm({ ...form, contact_number: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Site Location *</label>
                <input
                  required
                  type="text"
                  className="input-field"
                  placeholder="Area, landmark, city"
                  value={form.site_location}
                  onChange={(e) => setForm({ ...form, site_location: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Property Type</label>
                <select
                  className="input-field"
                  value={form.property_type}
                  onChange={(e) => setForm({ ...form, property_type: e.target.value })}
                >
                  <option>Residential Flat / Apartment</option>
                  <option>Independent Bungalow / Villa</option>
                  <option>Retail Shop / Showroom</option>
                  <option>Office / Commercial Space</option>
                  <option>Warehouse / Industrial Unit</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">{cfg.areaLabel}</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder={cfg.areaPlaceholder}
                  value={form.area_or_units}
                  onChange={(e) => setForm({ ...form, area_or_units: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Preferred Start Date</label>
                <input
                  type="date"
                  className="input-field"
                  value={form.preferred_date}
                  onChange={(e) => setForm({ ...form, preferred_date: e.target.value })}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Estimated Budget (₹) (Optional)</label>
                <input
                  type="number"
                  className="input-field"
                  placeholder="Approximate budget in INR"
                  value={form.estimated_budget}
                  onChange={(e) => setForm({ ...form, estimated_budget: e.target.value })}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Specific Requirements & Details *</label>
                <textarea
                  required
                  rows={4}
                  className="input-field"
                  placeholder="Describe your exact requirements, preferred brands, rooms, or site conditions..."
                  value={form.details}
                  onChange={(e) => setForm({ ...form, details: e.target.value })}
                />
              </div>

              <div className="sm:col-span-2">
                <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
                  {submitting ? 'Submitting Request...' : `Submit ${category} Request`}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
};
