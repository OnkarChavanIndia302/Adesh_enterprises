import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { HardHat, Menu, X, PhoneCall, ChevronDown, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';

const SERVICE_LINKS = [
  { name: 'All Services Overview', path: '/services' },
  { name: 'Labour Services (Add / Rent)', path: '/services/labour' },
  { name: 'Whole Building Construction', path: '/services/building-construction' },
  { name: 'Contract-Based Work', path: '/services/contract-work' },
  { name: 'Home Painting', path: '/services/painting' },
  { name: 'Light Fitting & Electrical', path: '/services/light-fitting' },
  { name: 'CCTV Camera Installation', path: '/services/cctv' },
  { name: 'Home Renovation', path: '/services/renovation' }
];

export const Navbar: React.FC = () => {
  const { settings } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
      {/* Top Bar */}
      <div className="bg-[#14283F] px-4 py-2 text-xs text-slate-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <p className="font-medium tracking-wide">{settings.tagline}</p>
          <div className="flex items-center gap-4">
            {(() => {
              const rawWa = String(settings.whatsapp_number || settings.phone_primary || '').replace(/\D/g, '');
              const waDigits = rawWa.length === 10 ? `91${rawWa}` : rawWa;
              const callRequestUrl = waDigits
                ? `https://wa.me/${waDigits}?text=${encodeURIComponent('Hello Adesh Enterprises, I would like to request a call back.')}`
                : `tel:${settings.phone_primary}`;
              return (
                <a
                  href={callRequestUrl}
                  target={waDigits ? '_blank' : undefined}
                  rel={waDigits ? 'noopener noreferrer' : undefined}
                  title="Send a call request on WhatsApp"
                  className="flex items-center gap-1.5 hover:text-[#F28C28]"
                >
              <PhoneCall className="h-3.5 w-3.5 text-[#F28C28]" />
              <span>{settings.phone_primary}</span>
                </a>
              );
            })()}
            <Link to="/quotation-lookup" className="flex items-center gap-1 text-[#F28C28] hover:underline">
              <FileText className="h-3.5 w-3.5" />
              <span>View My Quotation</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Nav */}
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#14283F] text-[#F28C28] shadow-md">
            <HardHat className="h-6 w-6" />
          </div>
          <div>
            <span className="block font-heading text-xl font-extrabold tracking-tight text-[#14283F]">
              ADESH <span className="text-[#F28C28]">ENTERPRISES</span>
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-widest text-slate-500">
              Construction & Home Improvement
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <div className="hidden items-center gap-7 lg:flex">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `text-sm font-semibold transition ${isActive ? 'text-[#F28C28]' : 'text-[#14283F] hover:text-[#F28C28]'}`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/about"
            className={({ isActive }) =>
              `text-sm font-semibold transition ${isActive ? 'text-[#F28C28]' : 'text-[#14283F] hover:text-[#F28C28]'}`
            }
          >
            About Us
          </NavLink>

          {/* Services Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setServicesOpen(true)}
            onMouseLeave={() => setServicesOpen(false)}
          >
            <Link
              to="/services"
              className="flex items-center gap-1 py-2 text-sm font-semibold text-[#14283F] transition hover:text-[#F28C28]"
            >
              <span>Services</span>
              <ChevronDown className="h-4 w-4" />
            </Link>
            {servicesOpen && (
              <div className="absolute left-0 top-full w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                {SERVICE_LINKS.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setServicesOpen(false)}
                    className="block rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#14283F] transition hover:bg-[#F4F6F8] hover:text-[#F28C28]"
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <NavLink
            to="/services/labour"
            className={({ isActive }) =>
              `text-sm font-semibold transition ${isActive ? 'text-[#F28C28]' : 'text-[#14283F] hover:text-[#F28C28]'}`
            }
          >
            Labour Portal
          </NavLink>

          <NavLink
            to="/projects"
            className={({ isActive }) =>
              `text-sm font-semibold transition ${isActive ? 'text-[#F28C28]' : 'text-[#14283F] hover:text-[#F28C28]'}`
            }
          >
            Our Projects
          </NavLink>

          <NavLink
            to="/contact"
            className={({ isActive }) =>
              `text-sm font-semibold transition ${isActive ? 'text-[#F28C28]' : 'text-[#14283F] hover:text-[#F28C28]'}`
            }
          >
            Contact Us
          </NavLink>
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <Link to="/services/building-construction" className="btn-primary py-2.5 text-xs">
            Get Free Estimate
          </Link>
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-2 text-[#14283F] hover:bg-slate-100 lg:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col space-y-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#14283F] hover:bg-[#F4F6F8]">
              Home
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#14283F] hover:bg-[#F4F6F8]">
              About Us
            </Link>
            <div className="rounded-lg bg-[#F4F6F8] p-2">
              <p className="px-2 py-1 text-xs font-bold uppercase text-slate-500">Services</p>
              {SERVICE_LINKS.map((s) => (
                <Link
                  key={s.path}
                  to={s.path}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-md px-2 py-1.5 text-sm font-medium text-[#14283F] hover:text-[#F28C28]"
                >
                  {s.name}
                </Link>
              ))}
            </div>
            <Link to="/projects" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#14283F] hover:bg-[#F4F6F8]">
              Our Projects
            </Link>
            <Link to="/quotation-lookup" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#F28C28] hover:bg-[#F4F6F8]">
              Customer Quotation Access
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#14283F] hover:bg-[#F4F6F8]">
              Contact Us
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
