import React, { useState } from 'react';
import { Phone, Mail, MapPin, MessageCircle, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';

export const ContactPage: React.FC = () => {
  const { settings } = useApp();
  const [form, setForm] = useState({
    name: '',
    email: '',
    contact_number: '',
    location: '',
    motive: 'New Building Construction',
    message: ''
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
      const res = await api.post('/public/contact', form);
      setSuccessMsg(res.data.message);
      setForm({
        name: '',
        email: '',
        contact_number: '',
        location: '',
        motive: 'New Building Construction',
        message: ''
      });
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="bg-[#14283F] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="text-xs font-bold uppercase tracking-widest text-[#F28C28]">Get In Touch</span>
          <h1 className="mt-2 font-heading text-3xl font-extrabold sm:text-5xl">Contact Adesh Enterprises</h1>
          <p className="mt-3 max-w-2xl text-slate-300">
            Reach out via phone, WhatsApp, or our enquiry form for site visits, quotations, and labour requirements.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-3">
          {/* Contact Info & Quick Action Buttons */}
          <div className="space-y-6">
            <div className="rounded-2xl bg-[#14283F] p-7 text-white shadow-lg">
              <h2 className="font-heading text-xl font-bold">Direct Support Desk</h2>
              <p className="mt-2 text-xs text-slate-300">Connect instantly with our construction desk.</p>

              <div className="mt-6 flex flex-col gap-3">
                <a
                  href={`https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent('Hello Adesh Enterprises, I need assistance regarding a project.')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow transition hover:bg-emerald-700"
                >
                  <MessageCircle className="h-5 w-5" /> Chat on WhatsApp
                </a>
                <a
                  href={`tel:${settings.phone_primary}`}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#F28C28] px-5 py-3.5 text-sm font-bold text-white shadow transition hover:bg-[#D97719]"
                >
                  <Phone className="h-5 w-5" /> Call {settings.phone_primary}
                </a>
              </div>

              <div className="mt-8 space-y-4 border-t border-slate-700 pt-6 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#F28C28]" />
                  <span>{settings.office_address}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 shrink-0 text-[#F28C28]" />
                  <span>{settings.email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 shrink-0 text-[#F28C28]" />
                  <span>{settings.working_hours}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-10 lg:col-span-2">
            <h2 className="font-heading text-2xl font-extrabold text-[#14283F]">Send Us an Enquiry</h2>
            <p className="mt-1 text-sm text-slate-500">All enquiries are recorded in our system and answered promptly.</p>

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
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Full Name *</label>
                <input
                  required
                  type="text"
                  className="input-field"
                  placeholder="Enter your name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Email Address</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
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
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Your Location *</label>
                <input
                  required
                  type="text"
                  className="input-field"
                  placeholder="City / Area"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Motive of Enquiry *</label>
                <select
                  className="input-field"
                  value={form.motive}
                  onChange={(e) => setForm({ ...form, motive: e.target.value })}
                >
                  <option>New Building Construction</option>
                  <option>Hire Labour on Rent</option>
                  <option>Contract-Based Work</option>
                  <option>Home Renovation / Painting</option>
                  <option>Electrical / Light Fitting / CCTV</option>
                  <option>Quotation & Site Visit Request</option>
                  <option>Vendor / Material Partnership</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Message *</label>
                <textarea
                  required
                  rows={4}
                  className="input-field"
                  placeholder="Tell us about your requirements..."
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                />
              </div>

              <div className="sm:col-span-2">
                <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
                  {submitting ? 'Sending...' : 'Send Enquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
};
