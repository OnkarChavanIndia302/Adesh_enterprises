import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Users, FileCheck2, Paintbrush, Lightbulb, Cctv, Wrench, ArrowRight } from 'lucide-react';

const ALL_SERVICES = [
  {
    title: 'Labour Services (Add & Rent)',
    subtitle: 'Workforce Marketplace & Registration',
    desc: 'Register as a skilled mason, electrician, painter, or helper—or rent verified labour teams on daily rates for your active construction site.',
    icon: Users,
    path: '/services/labour',
    cta: 'Open Labour Portal'
  },
  {
    title: 'Whole Building Construction',
    subtitle: 'With Material & Without Material',
    desc: 'Complete end-to-end execution of bungalows, residential apartments, and commercial complexes from excavation to final handover.',
    icon: Building2,
    path: '/services/building-construction',
    cta: 'Request Building Estimate'
  },
  {
    title: 'Contract-Based Work',
    subtitle: 'Specialized Civil & Structural Contracts',
    desc: 'Hire Adesh Enterprises on a lump-sum or sq.ft contract basis for RCC framing, brickwork, plastering, tiling, waterproofing, and compound walls.',
    icon: FileCheck2,
    path: '/services/contract-work',
    cta: 'Submit Contract Enquiry'
  },
  {
    title: 'Home Painting',
    subtitle: 'Interior, Exterior & Waterproof Coatings',
    desc: 'Dust-free sanding, wall putty leveling, luxury interior emulsions, royal textures, and weather-resistant exterior finishes.',
    icon: Paintbrush,
    path: '/services/painting',
    cta: 'Book Painting Service'
  },
  {
    title: 'Light Fitting & Electrical',
    subtitle: 'Residential & Commercial Electricals',
    desc: 'Complete house wiring, MCB/DB distribution panels, false ceiling COB & profile lights, chandeliers, and inverter backup setups.',
    icon: Lightbulb,
    path: '/services/light-fitting',
    cta: 'Book Electrical Service'
  },
  {
    title: 'CCTV Camera Installation',
    subtitle: '24/7 Smart Surveillance Systems',
    desc: 'HD & IP night-vision cameras, DVR/NVR installation, structured cabling, and mobile app live viewing for homes, shops, and warehouses.',
    icon: Cctv,
    path: '/services/cctv',
    cta: 'Book CCTV Setup'
  },
  {
    title: 'Home Renovation',
    subtitle: 'Modern Remodeling & Structural Upgrades',
    desc: 'Transform aging spaces with modular kitchen civil remodeling, bathroom waterproofing & tiling, room extensions, and elevation upgrades.',
    icon: Wrench,
    path: '/services/renovation',
    cta: 'Plan Your Renovation'
  }
];

export const ServicesPage: React.FC = () => {
  return (
    <div>
      <section className="bg-[#14283F] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="text-xs font-bold uppercase tracking-widest text-[#F28C28]">Our Capabilities</span>
          <h1 className="mt-2 font-heading text-4xl font-extrabold sm:text-5xl">
            Construction & Home Improvement Services
          </h1>
          <p className="mt-4 max-w-2xl text-slate-300">
            Select a specialized service below to submit your project requirements directly to our engineering and operations desk.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {ALL_SERVICES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:shadow-lg">
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#14283F] text-[#F28C28]">
                    <Icon className="h-6 w-6" />
                  </div>
                  <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#F28C28]">{item.subtitle}</p>
                  <h2 className="mt-1 font-heading text-xl font-bold text-[#14283F]">{item.title}</h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
                <Link to={item.path} className="btn-primary mt-6 w-full">
                  {item.cta} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
