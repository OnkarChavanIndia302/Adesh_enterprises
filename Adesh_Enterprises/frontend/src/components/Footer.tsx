import React from 'react';
import { Link } from 'react-router-dom';
import { HardHat, Phone, Mail, MapPin, Clock, MessageCircle, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Footer: React.FC = () => {
  const { settings } = useApp();

  return (
    <footer className="bg-[#14283F] text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Col 1 */}
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F28C28] text-white">
              <HardHat className="h-6 w-6" />
            </div>
            <span className="font-heading text-lg font-extrabold text-white">
              ADESH ENTERPRISES
            </span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            {settings.tagline} End-to-end civil construction, skilled labour deployment, turnkey residential & commercial buildings, painting, electrical, CCTV, and renovation experts.
          </p>
          <div className="mt-5 flex gap-3">
            <a
              href={`https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent('Hello Adesh Enterprises, I would like to enquire about construction services.')}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Us
            </a>
            <a
              href={`tel:${settings.phone_primary}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F28C28] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#D97719]"
            >
              <Phone className="h-4 w-4" />
              Call Now
            </a>
          </div>
        </div>

        {/* Col 2 */}
        <div>
          <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-white">Core Services</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/services/building-construction" className="hover:text-[#F28C28]">Whole Building Construction</Link></li>
            <li><Link to="/services/labour" className="hover:text-[#F28C28]">Labour Services (Add & Rent)</Link></li>
            <li><Link to="/services/contract-work" className="hover:text-[#F28C28]">Contract-Based Work</Link></li>
            <li><Link to="/services/renovation" className="hover:text-[#F28C28]">Home Renovation</Link></li>
            <li><Link to="/services/painting" className="hover:text-[#F28C28]">Home Painting</Link></li>
            <li><Link to="/services/light-fitting" className="hover:text-[#F28C28]">Light Fitting & Electrical</Link></li>
            <li><Link to="/services/cctv" className="hover:text-[#F28C28]">CCTV Camera Installation</Link></li>
          </ul>
        </div>

        {/* Col 3 */}
        <div>
          <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-white">Quick Links</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/about" className="hover:text-[#F28C28]">About Adesh Enterprises</Link></li>
            <li><Link to="/projects" className="hover:text-[#F28C28]">Completed Projects Gallery</Link></li>
            <li><Link to="/quotation-lookup" className="hover:text-[#F28C28]">Access Customer Quotation</Link></li>
            <li><Link to="/contact" className="hover:text-[#F28C28]">Request a Site Visit</Link></li>
            <li>
              <Link to="/owner/login" className="inline-flex items-center gap-1.5 text-slate-400 hover:text-[#F28C28]">
                <ShieldCheck className="h-4 w-4" />
                Owner Portal Login
              </Link>
            </li>
          </ul>
        </div>

        {/* Col 4 */}
        <div>
          <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-white">Office & Contact</h4>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F28C28]" />
              <span>{settings.office_address}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[#F28C28]" />
              <span>{settings.phone_primary} / {settings.phone_secondary}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[#F28C28]" />
              <span>{settings.email}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-[#F28C28]" />
              <span>{settings.working_hours}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800 px-4 py-5 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} {settings.company_name}. All Rights Reserved. | {settings.tagline}
      </div>
    </footer>
  );
};
