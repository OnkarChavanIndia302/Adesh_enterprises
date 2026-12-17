import { MessageCircle } from "lucide-react";
import { shareQuotationCodesSimple } from "../../utils/shareQuotationSimple";
import { openQuotationOnWhatsApp } from "../../utils/whatsappQuotation";
import React, { useEffect, useState } from 'react';
import { FilePlus, Trash2, CheckCircle2, KeyRound } from 'lucide-react';
import { api } from '../../api/client';
import { QuotationItem } from '../../types';
import { StatusBadge } from '../StatusBadge';

export const QuotationsSection: React.FC<{ prefillData?: any }> = ({ prefillData }) => {
  const [quotations, setQuotations] = useState<QuotationItem[]>([]);
  const [createdBanner, setCreatedBanner] = useState('');
  const [form, setForm] = useState({
    customer_name: prefillData?.name || prefillData?.customer_name || '',
    customer_phone: prefillData?.contact || prefillData?.phone || prefillData?.contact_number || '',
    customer_email: prefillData?.email || '',
    site_location: prefillData?.site_location || prefillData?.work_location || prefillData?.location || '',
    work_details: prefillData?.details || prefillData?.description || prefillData?.additional_requirements || '',
    labour_charges: '',
    material_charges: '',
    validity_date: '',
    terms_and_conditions:
      '1. 40% advance upon work order confirmation.\n2. 40% upon structural/milestone completion.\n3. 20% upon final handover & inspection.\n4. Quotation valid until the specified validity date.'
  });

  useEffect(() => {
    if (prefillData) {
      setForm((prev) => ({
        ...prev,
        customer_name: prefillData.name || prefillData.customer_name || '',
        customer_phone: prefillData.contact || prefillData.phone || prefillData.contact_number || '',
        site_location: prefillData.site_location || prefillData.work_location || prefillData.location || '',
        work_details: prefillData.details || prefillData.description || prefillData.additional_requirements || ''
      }));
    }
  }, [prefillData]);

  const loadQuotes = async () => {
    const res = await api.get('/admin/quotations');
    setQuotations(res.data?.data || []);
  };

  useEffect(() => {
    loadQuotes();
  }, []);

  const totalCost = (Number(form.labour_charges) || 0) + (Number(form.material_charges) || 0);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.post('/admin/quotations', form);
    setCreatedBanner(res.data.message);
    setForm({
      customer_name: '',
      customer_phone: '',
      customer_phone_alt: '',
      customer_email: '',
      site_location: '',
      work_details: '',
      labour_charges: '',
      material_charges: '',
      validity_date: '',
      terms_and_conditions: form.terms_and_conditions
    } as any);
    loadQuotes();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this quotation?')) return;
    await api.delete(`/admin/quotations/${id}`);
    loadQuotes();
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-heading text-2xl font-extrabold text-[#14283F]">Customer Quotation Generator</h2>
        <p className="text-sm text-slate-500">
          Create itemized quotations with a secure 6-digit PIN so customers can view and approve them online.
        </p>
      </div>

      {createdBanner && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <span>{createdBanner}</span>
        </div>
      )}

      <form onSubmit={handleCreate} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="font-heading text-lg font-bold text-[#14283F]">Prepare New Quotation</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Customer Name *</label>
            <input required className="input-field" value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Customer Phone *</label>
            <input required className="input-field" value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Site Location *</label>
            <input required className="input-field" value={form.site_location} onChange={(e) => setForm({ ...form, site_location: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Labour Charges (₹) *</label>
            <input required type="number" className="input-field" value={form.labour_charges} onChange={(e) => setForm({ ...form, labour_charges: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Material Charges (₹) *</label>
            <input required type="number" className="input-field" value={form.material_charges} onChange={(e) => setForm({ ...form, material_charges: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Validity Date *</label>
            <input required type="date" className="input-field" value={form.validity_date} onChange={(e) => setForm({ ...form, validity_date: e.target.value })} />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Detailed Scope of Work *</label>
            <textarea required rows={3} className="input-field" value={form.work_details} onChange={(e) => setForm({ ...form, work_details: e.target.value })} />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Terms & Conditions *</label>
            <textarea required rows={3} className="input-field" value={form.terms_and_conditions} onChange={(e) => setForm({ ...form, terms_and_conditions: e.target.value })} />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#F4F6F8] p-4">
          <div>
            <span className="text-xs font-bold uppercase text-slate-500">Total Estimated Cost</span>
            <p className="font-heading text-2xl font-extrabold text-[#14283F]">₹{totalCost.toLocaleString('en-IN')}</p>
          </div>
          <button type="submit" className="btn-primary">
            <FilePlus className="h-4 w-4" /> Generate & Issue Quotation
          </button>
        </div>
      </form>

      {/* Quotations Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6F8] text-xs font-bold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Quote Code</th>
                <th className="px-4 py-3">Access PIN</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Labour / Material</th>
                <th className="px-4 py-3">Total Cost</th>
                <th className="px-4 py-3">Validity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quotations.map((q) => (
                <tr key={q.id}>
                  <td className="px-4 py-3 font-bold text-[#14283F]">{q.quotation_code}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 font-mono text-xs font-bold text-amber-900">
                      <KeyRound className="h-3 w-3" /> {q.access_pin}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#14283F]">{q.customer_name}</p>
                    <p className="text-xs text-slate-500">{q.customer_phone}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    ₹{Number(q.labour_charges).toLocaleString()} + ₹{Number(q.material_charges).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-extrabold text-[#F28C28]">
                    ₹{Number(q.total_estimated_cost).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 text-xs">{new Date(q.validity_date).toLocaleDateString()}</td>
                  <td className="px-4 py-3"><StatusBadge status={q.status} /></td>
                  <td className="px-4 py-3 text-right">
                        <button
  type="button"
  onClick={() =>
    void shareQuotationCodesSimple({
      customerName: q.customer_name,
      phone: q.customer_phone,
      quoteCode: q.quotation_code,
      accessPin: q.access_pin,
      totalCost: q.total_cost,
    })
  }
  className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
>
  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
</button>
                    <button onClick={() => handleDelete(q.id)} className="rounded-lg bg-rose-50 p-2 text-rose-600 hover:bg-rose-600 hover:text-white">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
