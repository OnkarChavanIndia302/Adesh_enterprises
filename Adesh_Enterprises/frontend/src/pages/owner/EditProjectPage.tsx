import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, ImagePlus, Trash2 } from 'lucide-react';
import { api } from '../../api/client';

interface ManagerOption {
  id: number | string;
  name: string;
  manager_code?: string;
  specialization?: string;
  role?: string;
}

interface GalleryPhotoItem {
  url: string;
  caption?: string;
  stage?: string;
}

function calcDays(startStr: string, endStr: string): string {
  if (!startStr || !endStr) return '';
  const s = new Date(startStr);
  const e = new Date(endStr);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return '';
  return String(Math.max(0, Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24))));
}

const EditProjectPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [managers, setManagers] = useState<ManagerOption[]>([]);
  const [existingPhotos, setExistingPhotos] = useState<GalleryPhotoItem[]>([]);

  const [form, setForm] = useState({
    project_name: '',
    location: '',
    work_type: 'Whole Building Construction',
    project_status: 'Running',
    project_type: 'With Material',
    manager_id: '',
    project_start_date: '',
    end_date: '',
    days_taken: '',
    estimated_value: '',
    description: '',
    progress_caption: ''
  });

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const [progressFiles, setProgressFiles] = useState<File[]>([]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setErrorMsg('');
      try {
        const [projRes, mgrRes] = await Promise.all([
          api.get('/admin/projects'),
          api.get('/admin/managers').catch(() => ({ data: { data: [] } }))
        ]);

        const rawProj = projRes.data?.data ?? projRes.data?.projects ?? projRes.data ?? [];
        const list = Array.isArray(rawProj) ? rawProj : [];
        const project = list.find((item: any) => String(item.id) === String(id)) || null;

        const rawMgrs = mgrRes.data?.data ?? mgrRes.data?.managers ?? mgrRes.data ?? [];
        setManagers(Array.isArray(rawMgrs) ? rawMgrs : []);

        if (!project) {
          setErrorMsg('Project not found.');
        } else {
          const startIso = project.project_start_date ? String(project.project_start_date).slice(0, 10) : '';
          const endIso = project.end_date
            ? String(project.end_date).slice(0, 10)
            : project.completion_date
              ? String(project.completion_date).slice(0, 10)
              : '';
          const rawMgr = project.manager_id ?? project.assigned_manager_id ?? project.site_manager_id;
         const allPhotos: GalleryPhotoItem[] = [];
const photoSet = new Set<string>();
function collectUnique(raw: any, cap: string, stg: string) {
            if (!raw) return;
            if (typeof raw === "string") {
              const clean = raw.trim();
              if (clean && !photoSet.has(clean)) {
                photoSet.add(clean);
                allPhotos.push({ url: clean, caption: cap, stage: stg });
              }
              return;
            }
            if (Array.isArray(raw)) {
              raw.forEach(function(item, i) { collectUnique(item, cap + " " + (i + 1), stg); });
              return;
            }
            if (typeof raw === "object") {
              const clean = String(raw.url || raw.image_url || raw.secure_url || raw.src || "").trim();
              if (clean && !photoSet.has(clean)) {
                photoSet.add(clean);
                allPhotos.push({ url: clean, caption: raw.caption || raw.title || raw.stage || cap, stage: raw.stage || stg });
              }
            }
          }
          collectUnique(project.gallery && project.gallery.photos, "Gallery Photo", "Gallery");
          collectUnique(project.gallery && project.gallery.beforePhoto, "Before Photo", "Before");
          collectUnique(project.gallery && project.gallery.afterPhoto, "After Photo", "After");
          try { const galArr = JSON.parse(project.gallery_photos_json || "[]"); collectUnique(galArr, "Gallery Photo", "Gallery"); } catch (_) {}
          collectUnique(project.cover_image_url, "Cover Photo", "Cover");
          collectUnique(project.before_image_url, "Before Photo", "Before");
          collectUnique(project.after_image_url, "After Photo", "After");
          collectUnique(project.progress_photos, "Progress Photo", "Progress");
          collectUnique(project.photos, "Project Photo", "Project");
          setExistingPhotos(allPhotos);
          setForm({
            project_name: project.project_name || '',
            location: project.location || '',
            work_type: project.work_type || 'Whole Building Construction',
            project_status: project.project_status || 'Running',
            project_type: project.project_type || 'With Material',
            manager_id: rawMgr !== null && rawMgr !== undefined && String(rawMgr) !== '0' ? String(rawMgr) : '',
            project_start_date: startIso,
            end_date: endIso,
            days_taken: calcDays(startIso, endIso) || String(project.days_taken || ''),
            estimated_value:
              project.estimated_value !== null && project.estimated_value !== undefined
                ? String(project.estimated_value)
                : '',
            description: project.description || '',
            progress_caption: ''
          });
        }
      } catch (err: any) {
        setErrorMsg(err?.response?.data?.message || 'Failed to load project details.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  const handleDateChange = (field: 'project_start_date' | 'end_date', value: string) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      const computed = calcDays(next.project_start_date, next.end_date);
      if (computed !== '') next.days_taken = computed;
      return next;
    });
  };

  const handleRemoveQueuedPhoto = (idx: number) => {
    setProgressFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    setErrorMsg('');

    try {
      const fd = new FormData();
      fd.append('project_name', form.project_name);
      fd.append('location', form.location);
      fd.append('work_type', form.work_type);
      fd.append('project_status', form.project_status);
      fd.append('project_type', form.project_type);
      fd.append('manager_id', form.manager_id);
      fd.append('assigned_manager_id', form.manager_id);
      if (form.project_start_date) fd.append('project_start_date', form.project_start_date);
      if (form.end_date) {
        fd.append('end_date', form.end_date);
        fd.append('completion_date', form.end_date);
      }
      if (form.days_taken) fd.append('days_taken', form.days_taken);
      if (form.estimated_value) fd.append('estimated_value', form.estimated_value);
      fd.append('description', form.description);
      if (form.progress_caption) fd.append('progress_caption', form.progress_caption);

      if (coverFile) fd.append('cover_image', coverFile);
      if (beforeFile) fd.append('before_image', beforeFile);
      if (afterFile) fd.append('after_image', afterFile);
      progressFiles.forEach((f) => fd.append('gallery_photos', f));

      fd.append('existing_photo_urls', JSON.stringify(existingPhotos.map(function(ph){return ph.url;})));
      await api.put(`/admin/projects/${id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      navigate('/owner/dashboard');
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Failed to save project updates.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F8] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <button
          type="button"
          onClick={() => navigate('/owner/dashboard')}
          className="mb-6 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#14283F] shadow-sm hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Manage Projects
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#F28C28]">
            EDITING PROJECT #{id}
          </p>
          <h1 className="mt-1 font-heading text-2xl font-bold text-[#14283F]">
            Edit &ldquo;{form.project_name || 'Project'}&rdquo; — Add Photos &amp; Update Details
          </h1>

          {loading ? (
            <p className="mt-6 text-sm text-slate-600">Loading project details...</p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {errorMsg && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {errorMsg}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#14283F]">
                    PROJECT NAME *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.project_name}
                    onChange={(e) => setForm({ ...form, project_name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#14283F]">
                    LOCATION *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#14283F]">
                    PROJECT STATUS *
                  </label>
                  <select
                    value={form.project_status}
                    onChange={(e) => setForm({ ...form, project_status: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="Running">Running (Ongoing)</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#14283F]">
                    ASSIGN SITE MANAGER
                  </label>
                  <select
                    value={form.manager_id}
                    onChange={(e) => setForm({ ...form, manager_id: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">-- Unassigned --</option>
                    {managers.map((m) => (
                      <option key={m.id} value={String(m.id)}>
                        {m.name} {m.manager_code ? `(${m.manager_code})` : ''}{' '}
                        {m.specialization ? `- ${m.specialization}` : m.role ? `- ${m.role}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#14283F]">
                    WORK TYPE *
                  </label>
                  <select
                    value={form.work_type}
                    onChange={(e) => setForm({ ...form, work_type: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="Whole Building Construction">Whole Building Construction</option>
                    <option value="Home Renovation">Home Renovation</option>
                    <option value="Contract-Based Work">Contract-Based Work</option>
                    <option value="Home Painting">Home Painting</option>
                    <option value="Light Fitting">Light Fitting</option>
                    <option value="CCTV Camera Installation">CCTV Camera Installation</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#14283F]">
                    ESTIMATED VALUE (INR)
                  </label>
                  <input
                    type="number"
                    value={form.estimated_value}
                    onChange={(e) => setForm({ ...form, estimated_value: e.target.value })}
                    placeholder="e.g. 1500000"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#14283F]">
                    PROJECT START DATE
                  </label>
                  <input
                    type="date"
                    value={form.project_start_date}
                    onChange={(e) => handleDateChange('project_start_date', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#14283F]">
                    END / COMPLETION DATE
                  </label>
                  <input
                    type="date"
                    value={form.end_date}
                    onChange={(e) => handleDateChange('end_date', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#14283F]">
                    TOTAL DAYS TO COMPLETE
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={form.days_taken}
                    placeholder="Auto calculated"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-[#14283F]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#14283F]">
                  PROJECT DESCRIPTION *
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="flex items-center gap-2 text-xs font-bold uppercase text-[#14283F]">
                  <ImagePlus className="h-4 w-4 text-[#F28C28]" />
                  ADD MORE PROJECT / WORKING PROGRESS PHOTOS (SELECT MULTIPLE)
                </p>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => { const picked = Array.from(e.target.files || []); setProgressFiles(function(prev){ const seen = new Set(prev.map(function(f){ return f.name + '_' + f.size + '_' + f.lastModified; })); const next = prev.slice(); picked.forEach(function(f){ const key = f.name + '_' + f.size + '_' + f.lastModified; if (!seen.has(key)) { seen.add(key); next.push(f); } }); return next; }); e.target.value=''; }}
                  className="block w-full text-sm text-slate-700"
                />
                <input
                  type="text"
                  placeholder="Optional caption for these new photos (e.g., Plastering & Flooring Stage)"
                  value={form.progress_caption}
                  onChange={(e) => setForm({ ...form, progress_caption: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                {progressFiles.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {progressFiles.map((f, idx) => (
                      <div
                        key={`${f.name}-${idx}`}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                      >
                        <span className="truncate font-medium text-slate-700">{f.name}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveQueuedPhoto(idx)}
                          className="ml-2 text-red-600 hover:text-red-800"
                          title="Remove from upload queue"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>


              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#14283F]">
                    REPLACE COVER PHOTO
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                    className="block w-full text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#14283F]">
                    REPLACE BEFORE PHOTO
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setBeforeFile(e.target.files?.[0] || null)}
                    className="block w-full text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#14283F]">
                    REPLACE AFTER PHOTO
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setAfterFile(e.target.files?.[0] || null)}
                    className="block w-full text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#14283F] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1d3958] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving Updates & Photos...' : 'Save Project Updates'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/owner/dashboard')}
                  className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default EditProjectPage;
