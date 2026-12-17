import React, { useEffect, useState } from 'react';
import { Upload, Trash2, CheckCircle2, Pencil, Camera, X } from 'lucide-react';
import { api } from '../../api/client';
import { ProjectItem } from '../../types';

export const ManageProjectsSection: React.FC = () => {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [photoModalProject, setPhotoModalProject] = useState<any | null>(null);
  const [deletingPhotoUrl, setDeletingPhotoUrl] = useState('');

  const [form, setForm] = useState({
    project_name: '',
    location: '',
    work_type: 'Whole Building Construction',
    description: '',
    days_taken: '90',
    completion_date: '',
    cover_image_url: '',
    before_image_url: '',
    after_image_url: '',
    materialsUsed: 'OPC 53 Grade Cement, Fe-550D TMT Steel, Asian Paints Royale',
    highlights: 'Completed on schedule, Zero safety incidents'
  });

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);

  const loadProjects = async () => {
    const res = await api.get('/admin/projects');
    setProjects(res.data?.data || []);
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (coverFile) fd.append('cover_image', coverFile);
      if (beforeFile) fd.append('before_image', beforeFile);
      if (afterFile) fd.append('after_image', afterFile);

      const res = await api.post('/admin/projects', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setSuccessMsg(res.data.message);
      setForm({
        project_name: '',
        location: '',
        work_type: 'Whole Building Construction',
        description: '',
        days_taken: '90',
        completion_date: '',
        cover_image_url: '',
        before_image_url: '',
        after_image_url: '',
        materialsUsed: '',
        highlights: ''
      });
      setCoverFile(null);
      setBeforeFile(null);
      setAfterFile(null);
      loadProjects();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to upload project');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this project from public gallery?')) return;
    await api.delete(`/admin/projects/${id}`);
    loadProjects();
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-heading text-2xl font-extrabold text-[#14283F]">Manage Projects Gallery</h2>
        <p className="text-sm text-slate-500">
          Upload completed projects with Before & After photos to Cloudinary, MySQL, and MongoDB gallery metadata.
        </p>
      </div>

      {/* Add Project Form */}
      <form onSubmit={handleCreate} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="font-heading text-lg font-bold text-[#14283F]">Publish New Completed Project</h3>

        {successMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" /> {successMsg}
          </div>
        )}

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Project Name *</label>
            <input required className="input-field" value={form.project_name} onChange={(e) => setForm({ ...form, project_name: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Location *</label>
            <input required className="input-field" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Work Type *</label>
            <select className="input-field" value={form.work_type} onChange={(e) => setForm({ ...form, work_type: e.target.value })}>
              <option>Whole Building Construction</option>
              <option>Home Renovation</option>
              <option>Contract-Based Work</option>
              <option>Home Painting</option>
              <option>Light Fitting</option>
              <option>CCTV Camera Installation</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Days Taken *</label>
            <input required type="number" className="input-field" value={form.days_taken} onChange={(e) => setForm({ ...form, days_taken: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Completion Date *</label>
            <input required type="date" className="input-field" value={form.completion_date} onChange={(e) => setForm({ ...form, completion_date: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Materials Used (Comma separated)</label>
            <input className="input-field" value={form.materialsUsed} onChange={(e) => setForm({ ...form, materialsUsed: e.target.value })} />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Project Description *</label>
            <textarea required rows={3} className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          {/* File Uploads */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Main Cover Photo (Upload)</label>
            <input type="file" accept="image/*" className="input-field text-xs" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} />
            <input
              type="url"
              placeholder="Or paste Cover Image URL"
              className="input-field mt-2 text-xs"
              value={form.cover_image_url}
              onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Before Photo (Upload)</label>
            <input type="file" accept="image/*" className="input-field text-xs" onChange={(e) => setBeforeFile(e.target.files?.[0] || null)} />
            <input
              type="url"
              placeholder="Or paste Before Image URL"
              className="input-field mt-2 text-xs"
              value={form.before_image_url}
              onChange={(e) => setForm({ ...form, before_image_url: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">After Photo (Upload)</label>
            <input type="file" accept="image/*" className="input-field text-xs" onChange={(e) => setAfterFile(e.target.files?.[0] || null)} />
            <input
              type="url"
              placeholder="Or paste After Image URL"
              className="input-field mt-2 text-xs"
              value={form.after_image_url}
              onChange={(e) => setForm({ ...form, after_image_url: e.target.value })}
            />
          </div>
        </div>

        <button type="submit" disabled={submitting} className="btn-primary mt-6">
          <Upload className="h-4 w-4" /> {submitting ? 'Uploading to Cloudinary & Saving...' : 'Publish Project'}
        </button>
      </form>

      {/* Existing Projects List */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <div key={p.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <img src={p.cover_image_url} alt={p.project_name} className="h-44 w-full object-cover" />
            <div className="p-4">
              <span className="text-[11px] font-bold uppercase text-[#F28C28]">{p.work_type}</span>
              <h4 className="mt-1 font-heading text-base font-bold text-[#14283F]">{p.project_name}</h4>
              <p className="text-xs text-slate-500">{p.location} • {p.days_taken} Days</p>
              <div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" onClick={function(){window.history.pushState({},"","/owner/projects/"+p.id+"/edit");window.dispatchEvent(new PopStateEvent("popstate"));}} className="rounded-lg bg-[#14283F] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1e3a5c]"><Pencil className="h-3.5 w-3.5" /> Edit & Add Photos</button><button type="button" onClick={function(){handleDelete(p.id);}} className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-600 hover:text-white"><Trash2 className="h-3.5 w-3.5" /> Remove Project</button></div>
            </div>
          </div>
        ))}
      </div>
{photoModalProject && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
    <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <h3 className="text-lg font-bold text-[#14283F]">
          Edit Photos - {photoModalProject.project_name}
        </h3>
        <button
          type="button"
          onClick={() => setPhotoModalProject(null)}
          className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {Array.from(
          new Map<string, { url: string; label: string }>(
            [
              photoModalProject.cover_image_url
                ? [
                    photoModalProject.cover_image_url,
                    { url: photoModalProject.cover_image_url, label: 'Cover Photo' },
                  ]
                : null,
              photoModalProject.before_image_url
                ? [
                    photoModalProject.before_image_url,
                    { url: photoModalProject.before_image_url, label: 'Before Photo' },
                  ]
                : null,
              photoModalProject.after_image_url
                ? [
                    photoModalProject.after_image_url,
                    { url: photoModalProject.after_image_url, label: 'After Photo' },
                  ]
                : null,
              photoModalProject.gallery?.beforePhoto?.url
                ? [
                    photoModalProject.gallery.beforePhoto.url,
                    {
                      url: photoModalProject.gallery.beforePhoto.url,
                      label: 'Before Photo',
                    },
                  ]
                : null,
              photoModalProject.gallery?.afterPhoto?.url
                ? [
                    photoModalProject.gallery.afterPhoto.url,
                    {
                      url: photoModalProject.gallery.afterPhoto.url,
                      label: 'After Photo',
                    },
                  ]
                : null,
              ...((photoModalProject.gallery?.photos || []) as any[])
                .filter((it: any) => it && it.url)
                .map((it: any, i: number): [string, { url: string; label: string }] => [
                  it.url,
                  {
                    url: it.url,
                    label: it.caption || it.stage || `Photo ${i + 1}`,
                  },
                ]),
            ].filter(
              (pair): pair is [string, { url: string; label: string }] =>
                Array.isArray(pair) && Boolean(pair[0])
            )
          ).entries()
        ).map((entry: [string, { url: string; label: string }]) => {
          const ph = entry[1];
          return (
            <div
              key={ph.url}
              className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
            >
              <img src={ph.url} alt={ph.label} className="h-40 w-full object-cover" />
              <div className="flex items-center justify-between gap-2 p-3">
                <span className="truncate text-xs font-semibold text-slate-700">
                  {ph.label}
                </span>
                <button
                  type="button"
                  disabled={deletingPhotoUrl === ph.url}
                  onClick={async () => {
                    setDeletingPhotoUrl(ph.url);
                    try {
                      await api.delete(
                        `/admin/projects/${photoModalProject.id}/photos`,
                        { data: { url: ph.url } }
                      );
                      await loadProjects();
                      setPhotoModalProject((prev: any) => {
                        if (!prev) return null;
                        const ng = prev.gallery
                          ? {
                              ...prev.gallery,
                              photos: (prev.gallery.photos || []).filter(
                                (x: any) => x.url !== ph.url
                              ),
                              beforePhoto:
                                prev.gallery.beforePhoto?.url === ph.url
                                  ? { url: '', publicId: '' }
                                  : prev.gallery.beforePhoto,
                              afterPhoto:
                                prev.gallery.afterPhoto?.url === ph.url
                                  ? { url: '', publicId: '' }
                                  : prev.gallery.afterPhoto,
                            }
                          : null;
                        return {
                          ...prev,
                          cover_image_url:
                            prev.cover_image_url === ph.url ? '' : prev.cover_image_url,
                          before_image_url:
                            prev.before_image_url === ph.url ? '' : prev.before_image_url,
                          after_image_url:
                            prev.after_image_url === ph.url ? '' : prev.after_image_url,
                          gallery: ng,
                        };
                      });
                    } finally {
                      setDeletingPhotoUrl('');
                    }
                  }}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {deletingPhotoUrl === ph.url ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  </div>
)}
    </div>
  );
}
