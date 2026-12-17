import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, Users, FileCheck2, Paintbrush, Lightbulb, Cctv, Wrench,
  ArrowRight, CheckCircle2, Shield, Award, Clock, PhoneCall
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/client';
import { ProjectItem } from '../../types';

const SERVICES_OVERVIEW = [
  {
    title: 'Whole Building Construction',
    desc: 'Turnkey residential & commercial construction available With Material or Without Material.',
    icon: Building2,
    link: '/services/building-construction'
  },
  {
    title: 'Labour Services (Add & Rent)',
    desc: 'Hire verified masons, helpers, bar-benders & painters on daily rent, or register as skilled labour.',
    icon: Users,
    link: '/services/labour'
  },
  {
    title: 'Contract-Based Work',
    desc: 'Fixed-cost civil, flooring, waterproofing, plastering, and structural contracts with clear timelines.',
    icon: FileCheck2,
    link: '/services/contract-work'
  },
  {
    title: 'Home Painting',
    desc: 'Interior royale emulsion, exterior weather-shield, texture finishes, and damp-proof coatings.',
    icon: Paintbrush,
    link: '/services/painting'
  },
  {
    title: 'Light Fitting & Electrical',
    desc: 'Complete concealed wiring, modular switchboards, architectural LED profiles, and chandelier setups.',
    icon: Lightbulb,
    link: '/services/light-fitting'
  },
  {
    title: 'CCTV Camera Installation',
    desc: 'HD & IP night-vision security grids, NVR configuration, and mobile remote monitoring.',
    icon: Cctv,
    link: '/services/cctv'
  },
  {
    title: 'Home Renovation',
    desc: 'Kitchen remodeling, bathroom upgrades, structural extensions, and full home makeovers.',
    icon: Wrench,
    link: '/services/renovation'
  }
];

export const HomePage: React.FC = () => {
  const { settings } = useApp();
  const [featuredProjects, setFeaturedProjects] = useState<ProjectItem[]>([]);

  useEffect(() => {
    api.get('/public/projects')
      .then((res) => setFeaturedProjects(res.data?.data || []))
      .catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#14283F] text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1600&q=80')"
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#F28C28]/40 bg-[#F28C28]/15 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#F28C28]">
              <Shield className="h-3.5 w-3.5" /> Trusted Construction & Civil Engineering Partner
            </span>
            <h1 className="mt-6 font-heading text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
              {settings.tagline}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-200 sm:text-lg">
              From complete G+ multi-storey building construction and skilled labour deployment to luxury home renovations, painting, electrical, and CCTV surveillance — <strong className="text-white">Adesh Enterprises</strong> delivers precision engineering on every square foot.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/services/building-construction" className="btn-primary text-base">
                Start Building Contract <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                to="/services/labour"
                className="inline-flex items-center gap-2 rounded-lg border-2 border-white/80 bg-white/10 px-6 py-3 text-base font-semibold text-white backdrop-blur transition hover:bg-white hover:text-[#14283F]"
              >
                Hire Skilled Labour
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="relative z-10 mx-auto -mt-10 max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl md:grid-cols-4 md:p-8">
          <div className="border-r border-slate-100 pr-4">
            <p className="font-heading text-3xl font-extrabold text-[#F28C28] sm:text-4xl">{settings.years_experience}+</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-600">Years Experience</p>
          </div>
          <div className="md:border-r md:border-slate-100 md:pr-4">
            <p className="font-heading text-3xl font-extrabold text-[#14283F] sm:text-4xl">{settings.projects_completed}+</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-600">Projects Completed</p>
          </div>
          <div className="border-r border-slate-100 pr-4">
            <p className="font-heading text-3xl font-extrabold text-[#F28C28] sm:text-4xl">{settings.skilled_workers}+</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-600">Skilled Workforce</p>
          </div>
          <div>
            <p className="font-heading text-3xl font-extrabold text-[#14283F] sm:text-4xl">{settings.happy_clients}+</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-600">Happy Families & Clients</p>
          </div>
        </div>
      </section>

      {/* Services Grid */}

      {/* Featured Projects */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#F28C28]">Portfolio</span>
            <h2 className="mt-2 font-heading text-3xl font-extrabold text-[#14283F] sm:text-4xl">
              All & Recent Projects
            </h2>
          </div>
          <Link to="/projects" className="btn-navy">
            View Full Gallery <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {featuredProjects.map((proj) => (
            <Link
              key={proj.id}
              to={`/projects/${proj.id}`}
              className="group overflow-hidden rounded-2xl border border-teal-200/80 border-t-4 border-t-teal-600 bg-gradient-to-b from-blue-50/30 via-white to-teal-50/30 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-xl"
            >
              <div className="relative h-56 overflow-hidden">
                <img
                  src={proj.cover_image_url}
                  alt={proj.project_name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-[#14283F]/90 px-3 py-1 text-xs font-semibold text-white">
                  {proj.work_type}
                </span>
              </div>
              <div className="p-6">
                <p className="text-xs font-semibold text-[#F28C28]">{proj.location} • {proj.days_taken} Days</p>
                <h3 className="mt-1.5 font-heading text-lg font-bold text-[#14283F] group-hover:text-[#F28C28]">
                  {proj.project_name}
                </h3>
                <p className="mt-2 line-clamp-2 text-sm text-slate-600">{proj.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#F28C28]">What We Do</span>
            <h2 className="mt-2 font-heading text-3xl font-extrabold text-[#14283F] sm:text-4xl">
              Complete Construction & Home Solutions
            </h2>
          </div>
          <Link to="/services" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#F28C28] hover:underline">
            Explore All Services <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES_OVERVIEW.map((srv) => {
            const Icon = srv.icon;
            return (
              <Link
                key={srv.title}
                to={srv.link}
                className="group rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-[#F28C28] hover:shadow-lg"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#14283F] text-[#F28C28] transition group-hover:bg-[#F28C28] group-hover:text-white">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-heading text-xl font-bold text-[#14283F] group-hover:text-[#F28C28]">
                  {srv.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{srv.desc}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#14283F] group-hover:text-[#F28C28]">
                  Request Service <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="bg-[#14283F] py-20 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#F28C28]">Why Adesh Enterprises</span>
            <h2 className="mt-2 font-heading text-3xl font-extrabold sm:text-4xl">
              Engineered for Strength, Executed with Transparency
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
              Whether you choose a turnkey With-Material building package or hire specialized labour teams on daily rent, every milestone is tracked with transparent quotations and quality checks.
            </p>
            <div className="mt-8 space-y-4">
              {[
                { icon: Award, title: 'ISI-Certified Materials & Verified Masons', text: 'Strict adherence to structural safety standards and tested building materials.' },
                { icon: Clock, title: 'Committed Delivery Timelines', text: 'Clear project schedules with milestone tracking and zero hidden delays.' },
                { icon: CheckCircle2, title: 'Digital Quotations & Live Request Tracking', text: 'Receive itemized labour + material quotes directly online.' }
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-start gap-4 rounded-xl bg-white/5 p-4">
                    <Icon className="mt-1 h-6 w-6 shrink-0 text-[#F28C28]" />
                    <div>
                      <h4 className="font-heading text-base font-bold text-white">{item.title}</h4>
                      <p className="mt-1 text-xs text-slate-300">{item.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1000&q=80"
              alt="Adesh Enterprises Civil Engineering"
              className="rounded-2xl shadow-2xl"
            />
            <div className="mt-4 rounded-xl bg-[#F28C28] p-5 text-[#14283F] shadow-xl sm:absolute sm:-bottom-6 sm:-left-6 sm:mt-0 sm:max-w-xs">
              <p className="font-heading text-lg font-extrabold">Need Immediate Site Inspection?</p>
              <p className="mt-1 text-xs font-medium text-[#14283F]/90">Talk directly with our senior civil engineer.</p>
              <a href={`tel:${settings.phone_primary}`} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#14283F] px-4 py-2 text-xs font-bold text-white">
                <PhoneCall className="h-3.5 w-3.5" /> {settings.phone_primary}
              </a>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};
