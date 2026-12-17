import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { MapPin, Calendar, Clock, Search, ArrowRight, UserCheck, Camera, AlertCircle, RefreshCw } from 'lucide-react';
import { api } from '../../api/client';
import { ProjectItem } from '../../types';

interface ClientProjectItem extends Omit<ProjectItem, 'gallery'> {
  project_status?: string;
  manager_name?: string;
  gallery?: {
    photos?: { url?: string; stage?: string; caption?: string }[];
  };
}

const WORK_TYPES = [
  'All',
  'Whole Building Construction',
  'Home Renovation',
  'Contract-Based Work',
  'Home Painting',
  'Light Fitting',
  'CCTV Camera Installation'
];

export const ProjectsGalleryPage: React.FC = () => {
  const [projects, setProjects] = useState<ClientProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [search, setSearch] = useState('');

  const fetchProjects = async () => {
    setLoading(true);
    setErrorMsg('');
    const queryParams = { work_type: selectedType, search };
    try {
      const res = await api.get('/public/projects', { params: queryParams });
      const list = res.data?.data;
      if (Array.isArray(list)) {
        setProjects(list);
        return;
      }
      // Fallback if VITE_API_URL was pointing to frontend dev server HTML
      const directRes = await axios.get('http://localhost:5000/api/public/projects', { params: queryParams });
      setProjects(Array.isArray(directRes.data?.data) ? directRes.data.data : []);
    } catch (err: any) {
      try {
        const directRes = await axios.get('http://localhost:5000/api/public/projects', { params: queryParams });
        if (Array.isArray(directRes.data?.data)) {
          setProjects(directRes.data.data);
          return;
        }
      } catch (_) {}
      setProjects([]);
      setErrorMsg(
        err?.response?.data?.message ||
          'Cannot connect to backend on http://localhost:5000. Make sure npm start is running inside backend.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [selectedType]);

  const formatProjectDate = (project: ClientProjectItem) => {
    if (!project.completion_date) {
      return project.project_status || 'Ongoing';
    }
    const parsed = new Date(project.completion_date);
    if (Number.isNaN(parsed.getTime()) || parsed.getFullYear() <= 1970) {
      return project.project_status || 'Ongoing';
    }
    return parsed.toLocaleDateString('en-IN', {
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <div>
      <section className="bg-[#14283F] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="text-xs font-bold uppercase tracking-widest text-[#F28C28]">Showcase</span>
          <h1 className="mt-2 font-heading text-3xl font-extrabold sm:text-5xl">Our Projects</h1>
          <p className="mt-3 max-w-2xl text-slate-300">
            Explore our running and delivered construction, renovation, electrical, painting, and CCTV installations—complete with timelines, working progress photos, and Before & After transformations.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-2">
            {WORK_TYPES.map((wt) => (
              <button
                key={wt}
                onClick={() => setSelectedType(wt)}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                  selectedType === wt
                    ? 'bg-[#14283F] text-white'
                    : 'bg-[#F4F6F8] text-slate-700 hover:bg-slate-200'
                }`}
              >
                {wt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchProjects();
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search project or location..."
                className="input-field pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-primary py-2.5">Search</button>
          </form>
        </div>

        {loading ? (
          <div className="py-20 text-center text-sm font-medium text-slate-500">Loading project gallery...</div>
        ) : errorMsg ? (
          <div className="mt-10 rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
            <div className="mx-auto flex max-w-xl flex-col items-center gap-3">
              <AlertCircle className="h-7 w-7 text-rose-600" />
              <p className="font-heading text-base font-bold text-rose-900">Could Not Load Projects</p>
              <p className="text-sm text-rose-700">{errorMsg}</p>
              <button
                type="button"
                onClick={fetchProjects}
                className="mt-2 inline-flex items-center gap-2 rounded-lg bg-[#14283F] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e3a5c]"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry Loading Projects
              </button>
            </div>
          </div>
        ) : projects.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <p className="font-heading text-lg font-bold text-[#14283F]">No projects match your current filter.</p>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => {
              const workingPhotosCount = (project.gallery?.photos || []).filter(
                (ph) => ph.stage === 'Working Progress'
              ).length;
              return (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative h-60 overflow-hidden bg-slate-100">
                    <img
                      src={project.cover_image_url}
                      alt={project.project_name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-[#14283F]/90 px-3 py-1 text-xs font-bold text-white">
                      {project.work_type}
                    </span>
                    <span className="absolute right-3 top-3 rounded-full bg-amber-500/95 px-2.5 py-1 text-[11px] font-bold text-white">
                      {project.project_status || 'Running'}
                    </span>
                    {workingPhotosCount > 0 && (
                      <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-md bg-emerald-700/95 px-2.5 py-1 text-[11px] font-bold text-white">
                        <Camera className="h-3 w-3" /> {workingPhotosCount} Working Photo(s)
                      </span>
                    )}
                    {project.before_image_url && project.after_image_url && (
                      <span className="absolute bottom-3 right-3 rounded-md bg-[#F28C28] px-2.5 py-1 text-[11px] font-bold text-white">
                        Before & After Available
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <h2 className="font-heading text-xl font-bold text-[#14283F] group-hover:text-[#F28C28]">
                        {project.project_name}
                      </h2>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-[#F28C28]" /> {project.location}
                      </p>
                      {project.manager_name && (
                        <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                          <UserCheck className="h-3.5 w-3.5 text-[#14283F]" /> Site Manager: {project.manager_name}
                        </p>
                      )}
                      <p className="mt-3 line-clamp-2 text-sm text-slate-600">{project.description}</p>
                    </div>

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#F28C28]" /> {project.days_taken} Days Taken
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-[#F28C28]" />{' '}
                          {formatProjectDate(project)}
                        </span>
                      </div>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#F28C28]">
                        View Case Study & Photos <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
