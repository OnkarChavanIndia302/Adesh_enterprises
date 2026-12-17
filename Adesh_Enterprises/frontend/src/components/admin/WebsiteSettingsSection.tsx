import React, { useEffect, useState } from 'react';
import { Save, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/client';

export const WebsiteSettingsSection: React.FC = () => {
  const { settings, refreshSettings } = useApp();
  const [form, setForm] = useState<Record<string, any>>({
    company_name: '',
    tagline: '',
    phone_primary: '',
    phone_secondary: '',
    whatsapp_number: '',
    email: '',
    office_address: '',
    working_hours: '',
    years_experience: 0,
    projects_completed: 0,
    skilled_workers: 0,
    happy_clients: 0,
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (settings && Object.keys(settings).length > 0) {
      setForm((prev) => ({
        ...prev,
        ...settings,
        years_experience: settings.years_experience ?? prev.years_experience ?? 0,
        projects_completed: settings.projects_completed ?? prev.projects_completed ?? 0,
        skilled_workers: settings.skilled_workers ?? prev.skilled_workers ?? 0,
        happy_clients: settings.happy_clients ?? prev.happy_clients ?? 0,
      }));
    }
  }, [settings]);

  const toSafeNumber = (val: any, fallback = 0) => {
    if (val === '' || val === null || val === undefined) return fallback;
    const cleaned = String(val).replace(/[^\d.-]/g, '');
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : fallback;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const payload = {
        ...form,
        company_name: String(form.company_name || '').trim(),
        tagline: String(form.tagline || '').trim(),
        phone_primary: String(form.phone_primary || '').trim(),
        phone_secondary: String(form.phone_secondary || '').trim(),
        whatsapp_number: String(form.whatsapp_number || '').trim(),
        email: String(form.email || '').trim(),
        office_address: String(form.office_address || '').trim(),
        working_hours: String(form.working_hours || '').trim(),
        years_experience: toSafeNumber(form.years_experience, 0),
        projects_completed: toSafeNumber(form.projects_completed, 0),
        skilled_workers: toSafeNumber(form.skilled_workers, 0),
        happy_clients: toSafeNumber(form.happy_clients, 0),
      };
      const res = await api.put('/admin/settings', payload);
      await refreshSettings();
      setSavedMsg(res.data?.message || 'Website settings saved successfully.');
    } catch (err: any) {
      alert(err.response?.data?.message || err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-extrabold text-[#14283F]">Website & Company Settings</h2>
        <p className="text-sm text-slate-500">Update contact numbers, WhatsApp number, office address, and homepage statistics.</p>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" /> {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Company Name</label>
          <input
            type="text"
            className="input-field"
            value={form.company_name ?? ''}
            onChange={(e) => setForm({ ...form, company_name: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Tagline</label>
          <input
            type="text"
            className="input-field"
            value={form.tagline ?? ''}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Primary Phone</label>
          <input
            type="text"
            className="input-field"
            value={form.phone_primary ?? ''}
            onChange={(e) => setForm({ ...form, phone_primary: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Secondary Phone</label>
          <input
            type="text"
            className="input-field"
            value={form.phone_secondary ?? ''}
            onChange={(e) => setForm({ ...form, phone_secondary: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-slate-700">WhatsApp Number (Country Code + Digits)</label>
          <input
            type="text"
            className="input-field"
            value={form.whatsapp_number ?? ''}
            onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Official Email</label>
          <input
            type="email"
            className="input-field"
            value={form.email ?? ''}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Office Address</label>
          <input
            type="text"
            className="input-field"
            value={form.office_address ?? ''}
            onChange={(e) => setForm({ ...form, office_address: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Working Hours</label>
          <input
            type="text"
            className="input-field"
            value={form.working_hours ?? ''}
            onChange={(e) => setForm({ ...form, working_hours: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Years of Experience</label>
          <input
            type="text"
            inputMode="numeric"
            className="input-field"
            value={form.years_experience ?? ''}
            onChange={(e) => setForm({ ...form, years_experience: e.target.value.replace(/[^\d]/g, '') })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Projects Completed</label>
          <input
            type="text"
            inputMode="numeric"
            className="input-field"
            value={form.projects_completed ?? ''}
            onChange={(e) => setForm({ ...form, projects_completed: e.target.value.replace(/[^\d]/g, '') })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Skilled Workers</label>
          <input
            type="text"
            inputMode="numeric"
            className="input-field"
            value={form.skilled_workers ?? ''}
            onChange={(e) => setForm({ ...form, skilled_workers: e.target.value.replace(/[^\d]/g, '') })}
          />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Website Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};