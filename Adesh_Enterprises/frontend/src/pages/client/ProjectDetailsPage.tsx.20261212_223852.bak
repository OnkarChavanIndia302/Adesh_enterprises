import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Clock, Calendar, CheckCircle2, Layers } from 'lucide-react';
import { api } from '../../api/client';
import { ProjectItem } from '../../types';

export const ProjectDetailsPage: React.FC = () => {
  const { id } = useParams();
  const [project, setProject] = useState<ProjectItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState('');

  useEffect(() => {
    api.get(`/public/projects/${id}`)
      .then((res) => {
        const data = res.data?.data;
        setProject(data);
        setActiveImage(data?.cover_image_url || '');
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="py-24 text-center text-sm font-semibold text-slate-500">Loading project details...</div>;
  }

  if (!project) {
    return (
      <div className="py-24 text-center">
        <p className="font-heading text-xl font-bold text-[#14283F]">Project not found.</p>
        <Link to="/projects" className="btn-primary mt-4">Back to Projects</Link>
      </div>
    );
  }

  const photos = project.gallery?.photos?.length
    ? project.gallery.photos
    : [{ url: project.cover_image_url, caption: project.project_name }];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <Link to="/projects" className="inline-flex items-center gap-2 text-sm font-bold text-[#14283F] hover:text-[#F28C28]">
        <ArrowLeft className="h-4 w-4" /> Back to All Projects
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-3">
        {/* Left Gallery */}
        <div className="lg:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
            <img
              src={activeImage || project.cover_image_url}
              alt={project.project_name}
              className="h-[380px] w-full object-cover sm:h-[460px]"
            />
          </div>

          {photos.length > 1 && (
            <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
              {photos.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImage(p.url)}
                  className={`h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    activeImage === p.url ? 'border-[#F28C28]' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={p.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Before & After Comparison */}
          {(project.before_image_url || project.after_image_url) && (
            <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="font-heading text-xl font-extrabold text-[#14283F]">Before & After Transformation</h2>
              <div className="mt-4 grid gap-6 sm:grid-cols-2">
                {project.before_image_url && (
                  <div>
                    <span className="mb-2 inline-block rounded bg-slate-800 px-2.5 py-1 text-xs font-bold text-white">
                      BEFORE WORK
                    </span>
                    <img
                      src={project.before_image_url}
                      alt="Before"
                      className="h-60 w-full rounded-xl object-cover"
                    />
                  </div>
                )}
                {project.after_image_url && (
                  <div>
                    <span className="mb-2 inline-block rounded bg-[#F28C28] px-2.5 py-1 text-xs font-bold text-white">
                      AFTER COMPLETION
                    </span>
                    <img
                      src={project.after_image_url}
                      alt="After"
                      className="h-60 w-full rounded-xl object-cover"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Project Specs */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <span className="rounded-full bg-[#F28C28]/15 px-3 py-1 text-xs font-bold text-[#F28C28]">
              {project.work_type}
            </span>
            <h1 className="mt-3 font-heading text-2xl font-extrabold text-[#14283F]">{project.project_name}</h1>

            <div className="mt-5 space-y-3 border-y border-slate-100 py-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-500"><MapPin className="h-4 w-4 text-[#F28C28]" /> Location</span>
                <span className="font-bold text-[#14283F]">{project.location}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-500"><Clock className="h-4 w-4 text-[#F28C28]" /> Days Taken</span>
                <span className="font-bold text-[#14283F]">{project.days_taken} Days</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-500"><Calendar className="h-4 w-4 text-[#F28C28]" /> Completed</span>
                <span className="font-bold text-[#14283F]">
                  {new Date(project.completion_date).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                  })}
                </span>
              </div>
            </div>

            <div className="mt-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Project Scope & Execution</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{project.description}</p>
            </div>

            {project.gallery?.materialsUsed && project.gallery.materialsUsed.length > 0 && (
              <div className="mt-6">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Layers className="h-3.5 w-3.5 text-[#F28C28]" /> Materials & Specs
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {project.gallery.materialsUsed.map((m, i) => (
                    <span key={i} className="rounded-lg bg-[#F4F6F8] px-3 py-1 text-xs font-semibold text-[#14283F]">
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {project.gallery?.highlights && project.gallery.highlights.length > 0 && (
              <div className="mt-6 space-y-2">
                {project.gallery.highlights.map((h, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{h}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#14283F] p-6 text-white">
            <h3 className="font-heading text-lg font-bold">Want Similar Results for Your Property?</h3>
            <p className="mt-1.5 text-xs text-slate-300">Request a free site evaluation and itemized quotation today.</p>
            <Link to="/contact" className="btn-primary mt-4 w-full">
              Enquire Now
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
