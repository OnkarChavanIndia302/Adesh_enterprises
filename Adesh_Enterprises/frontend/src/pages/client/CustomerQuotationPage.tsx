import React, { useState } from 'react';
import { FileText, ShieldCheck, CheckCircle2, XCircle, Printer } from 'lucide-react';
import { api } from '../../api/client';
import { QuotationItem } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

export const CustomerQuotationPage: React.FC = () => {
  const [quotationCode, setQuotationCode] = useState('');
  const [accessPin, setAccessPin] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [quotation, setQuotation] = useState<QuotationItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setActionMsg('');
    try {
      const res = await api.post('/public/quotations/verify', {
        quotation_code: quotationCode,
        access_pin: accessPin,
        customer_phone: customerPhone
      });
      setQuotation(res.data.data);
    } catch (err: any) {
      setQuotation(null);
      setError(err.response?.data?.message || 'Unable to verify quotation.');
    } finally {
      setLoading(false);
    }
  };

  const handleDecision = async (decision: 'Accepted' | 'Rejected') => {
    if (!quotation) return;
    try {
      const res = await api.put(`/public/quotations/${quotation.quotation_code}/respond`, {
        access_pin: quotation.access_pin,
        decision
      });
      setActionMsg(res.data.message);
      setQuotation({ ...quotation, status: decision });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to record response.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-10">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#14283F] text-[#F28C28]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-[#14283F]">Secure Customer Quotation Portal</h1>
            <p className="text-sm text-slate-500">Enter your Quotation Reference Code and 6-digit PIN provided by Adesh Enterprises.</p>
          </div>
        </div>

        <form onSubmit={handleLookup} className="mt-6 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Quotation Code *</label>
            <input
              required
              type="text"
              className="input-field uppercase"
              placeholder="QT-2026-XXXXX"
              value={quotationCode}
              onChange={(e) => setQuotationCode(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">6-Digit Access PIN</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. 482910"
              value={accessPin}
              onChange={(e) => setAccessPin(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Or Registered Phone</label>
            <input
              type="tel"
              className="input-field"
              placeholder="98XXXXXXXX"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
            />
          </div>
          <div className="sm:col-span-3">
            <button type="submit" disabled={loading} className="btn-primary">
              <FileText className="h-4 w-4" /> {loading ? 'Verifying...' : 'Access My Quotation'}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}
      </div>

      {quotation && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#F28C28]">Official Estimate</span>
              <h2 className="mt-1 font-heading text-2xl font-extrabold text-[#14283F]">{quotation.quotation_code}</h2>
              <p className="mt-1 text-sm text-slate-600">
                Prepared for <strong>{quotation.customer_name}</strong> ({quotation.customer_phone}) — {quotation.site_location}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge status={quotation.status} />
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-[#14283F] hover:bg-slate-100"
              >
                <Printer className="h-3.5 w-3.5" /> Print
              </button>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Scope of Work & Specifications</h3>
            <p className="mt-2 whitespace-pre-line rounded-xl bg-[#F4F6F8] p-4 text-sm leading-relaxed text-slate-800">
              {quotation.work_details}
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-semibold text-slate-500">Labour Charges</p>
              <p className="mt-1 font-heading text-xl font-extrabold text-[#14283F]">
                ₹{Number(quotation.labour_charges).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-semibold text-slate-500">Material Charges</p>
              <p className="mt-1 font-heading text-xl font-extrabold text-[#14283F]">
                ₹{Number(quotation.material_charges).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-xl bg-[#14283F] p-4 text-white">
              <p className="text-xs font-semibold text-slate-300">Total Estimated Cost</p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-[#F28C28]">
                ₹{Number(quotation.total_estimated_cost).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500">Valid Until</h4>
              <p className="mt-1 text-sm font-bold text-[#14283F]">
                {new Date(quotation.validity_date).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500">Terms & Conditions</h4>
              <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                {quotation.terms_and_conditions}
              </p>
            </div>
          </div>

          {actionMsg && (
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
              {actionMsg}
            </div>
          )}

          {quotation.status === 'Sent' && (
            <div className="mt-8 flex flex-wrap gap-3 border-t border-slate-200 pt-6">
              <button
                onClick={() => handleDecision('Accepted')}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" /> Accept Quotation
              </button>
              <button
                onClick={() => handleDecision('Rejected')}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-6 py-3 text-sm font-bold text-rose-700 hover:bg-rose-100"
              >
                <XCircle className="h-4 w-4" /> Decline Quotation
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
