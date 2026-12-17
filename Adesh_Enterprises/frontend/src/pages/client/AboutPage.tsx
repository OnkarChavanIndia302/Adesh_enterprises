import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, HardHat, Target, Eye, ArrowRight, Award } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AboutPage: React.FC = () => {
  const { settings } = useApp();

  return (
    <div>
      <section className="bg-[#14283F] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="text-xs font-bold uppercase tracking-widest text-[#F28C28]">About Us</span>
          <h1 className="mt-2 font-heading text-4xl font-extrabold sm:text-5xl">
            About {settings.company_name}
          </h1>
          <p className="mt-4 max-w-2xl text-slate-300">
            {settings.tagline} Delivering reliable civil engineering, skilled manpower supply, and modern home improvement services across Maharashtra.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="relative">
            <img
              src="/images/tushar-taware.jpg"
              alt="Tushar Taware - Founder & Civil Engineer, Adesh Enterprises"
              className="h-[460px] w-full rounded-2xl object-cover object-top shadow-xl"
            />
            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-md sm:absolute sm:bottom-5 sm:left-5 sm:right-5 sm:mt-0 sm:bg-white/95 sm:backdrop-blur">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-heading text-lg font-extrabold text-[#14283F]">Tushar Taware</p>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#F28C28]">
                    Founder &amp; Civil Engineer
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#14283F] px-3 py-1.5 text-xs font-semibold text-white">
                  <Award className="h-4 w-4 text-[#F28C28]" />
                  {settings.years_experience}+ Years Exp.
                </span>
              </div>
            </div>
          </div>

          <div>
            <span className="inline-block rounded-full bg-[#F28C28]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#F28C28]">
              Leadership &amp; Engineering Heritage
            </span>
            <h2 className="mt-3 font-heading text-3xl font-extrabold text-[#14283F]">
              Led by Civil Engineer Tushar Taware ? Over {settings.years_experience} Years of Excellence
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              Founded and led by <strong>Tushar Taware</strong>, a qualified <strong>Civil Engineer</strong>, Adesh Enterprises was built on a commitment to structural integrity, engineering precision, and honest pricing. Beginning his journey with hands-on site supervision and residential contracting, Tushar Taware established the company to bridge the gap between architectural vision and disciplined on-site execution across Pune and Maharashtra.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              Under his direct engineering oversight, Adesh Enterprises has grown into a full-spectrum construction and home improvement firm ? delivering turnkey G+ building contracts, verified mason and skilled labour deployment, and modern home painting, electrical, lighting, and CCTV installations with complete transparency.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                'Civil Engineer-Led Site Supervision',
                'With & Without Material Contracts',
                'Verified & Skilled Labour Network',
                'Transparent Itemized Quotations',
                'On-Time Milestone Handover',
                'Post-Completion Support'
              ].map((point) => (
                <div key={point} className="flex items-center gap-2 text-sm font-semibold text-[#14283F]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F28C28]" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-16 grid gap-8 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <Target className="h-9 w-9 text-[#F28C28]" />
            <h3 className="mt-4 font-heading text-xl font-bold text-[#14283F]">Our Mission</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              To deliver durable, safe, and aesthetically refined structures while empowering skilled construction workers with steady employment.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <Eye className="h-9 w-9 text-[#F28C28]" />
            <h3 className="mt-4 font-heading text-xl font-bold text-[#14283F]">Our Vision</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              To be the most trusted name in residential and commercial construction by combining traditional craftsmanship with transparent digital workflows.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <HardHat className="h-9 w-9 text-[#F28C28]" />
            <h3 className="mt-4 font-heading text-xl font-bold text-[#14283F]">Safety &amp; Quality</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Every project follows strict structural curing, load testing, electrical safety grounding, and multi-stage supervisor checklists.
            </p>
          </div>
        </div>

        <div className="mt-16 rounded-2xl bg-[#14283F] p-8 text-center text-white sm:p-12">
          <h3 className="font-heading text-2xl font-extrabold sm:text-3xl">Ready to Discuss Your Upcoming Project?</h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">
            Submit your project requirements online or connect with our team for a free consultation.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <Link to="/contact" className="btn-primary">
              Contact Us Today <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/projects" className="rounded-lg border border-white/30 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10">
              Browse Completed Projects
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
