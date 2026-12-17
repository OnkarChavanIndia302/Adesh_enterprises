import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, UserPlus, Users, HardHat, UserCog, Building2, FileCheck2,
  Wrench, Mail, FolderKanban, FileText, Settings, LogOut, Bell, Menu, X
, Phone} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/client';
import { RecordsManagerSection } from '../../components/admin/RecordsManagerSection';
import { ManageLabourSection } from '../../components/admin/ManageLabourSection';
import { MyLaboursSection } from '../../components/admin/MyLaboursSection';
import { MyManagersSection } from '../../components/admin/MyManagersSection';
import { ManageProjectsSection } from '../../components/admin/ManageProjectsSection';
import { QuotationsSection } from '../../components/admin/QuotationsSection';
import { WebsiteSettingsSection } from '../../components/admin/WebsiteSettingsSection';

type SectionId =
  | 'overview'
  | 'labour_registrations'
  | 'labour_requests'
  | 'my_managers'
  | 'my_labours'
  | 'manage_labour'
  | 'building_contracts'
  | 'contract_work_requests'
  | 'service_requests'
  | 'contact_enquiries'
  | 'manage_projects'
  | 'quotations'
  | 'settings';


const SERVICE_ACTIVITY_GROUPS: { key: string; label: string; section?: SectionId; matches: string[] }[] = [
  { key: 'labour_requests', label: 'Labour Rent Requests', section: 'labour_requests', matches: ['labour_request', 'labour rent', 'rent'] },
  { key: 'labour_registrations', label: 'Labour Registrations', section: 'labour_registrations', matches: ['labour_registration', 'registered labour', 'registration'] },
  { key: 'building_contracts', label: 'Building Contracts', section: 'building_contracts', matches: ['building_contract', 'building contract'] },
  { key: 'contract_work_requests', label: 'Contract Base Services', section: 'contract_work_requests', matches: ['contract_work', 'contract work'] },
  { key: 'service_requests', label: 'Contract Base Services', section: 'service_requests', matches: ['service_request', 'painting', 'electrical', 'cctv', 'renovation'] },
  { key: 'contact_enquiries', label: 'Contact Enquiries', section: 'contact_enquiries', matches: ['contact_enquir', 'contact'] }
];

function getActivityServiceGroup(item: any) {
  const hay = [
    item?.type,
    item?.table,
    item?.source,
    item?.category,
    item?.service,
    item?.service_type,
    item?.title,
    item?.description,
    item?.message
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  for (const grp of SERVICE_ACTIVITY_GROUPS) {
    if (grp.matches.some((m) => hay.includes(m))) return grp;
  }
  return { key: 'other', label: 'Other Incoming Activity', matches: [] };
}


type PendingServiceMeta = {
  key: string;
  label: string;
  section: SectionId;
};

function isPendingActivity(item: any): boolean {
  const statusText = String(item?.status ?? '').trim().toLowerCase();
  if (statusText === 'pending') return true;
  const combined = [
    item?.status,
    item?.title,
    item?.message,
    item?.description,
    item?.label
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return /pending/.test(combined) && !/accepted|approved|rejected|completed|closed/.test(combined);
}

function resolvePendingService(item: any): PendingServiceMeta {
  const hay = [
    item?.table,
    item?.type,
    item?.entity,
    item?.category,
    item?.service,
    item?.title,
    item?.message,
    item?.description
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (hay.includes('labour_request') || hay.includes('labour request') || hay.includes('labour rent') || hay.includes('booking')) {
    return { key: 'labour_requests', label: 'Labour Rent Requests', section: 'labour_requests' };
  }
  if (hay.includes('labour_registration') || hay.includes('labour registration') || hay.includes('registered labour')) {
    return { key: 'labour_registrations', label: 'Labour Registrations', section: 'labour_registrations' };
  }
  if (hay.includes('building_contract') || hay.includes('building contract')) {
    return { key: 'building_contracts', label: 'Building Contracts', section: 'building_contracts' };
  }
  if (hay.includes('contract_work') || hay.includes('contract work')) {
    return { key: 'contract_work_requests', label: 'Contract Base Services', section: 'contract_work_requests' };
  }
  if (hay.includes('service_request') || hay.includes('service request')) {
    return { key: 'service_requests', label: 'Contract Base Services', section: 'service_requests' };
  }
  if (hay.includes('contact')) {
    return { key: 'contact_enquiries', label: 'Contact Enquiries', section: 'contact_enquiries' };
  }
  return { key: 'other', label: 'Other Requests', section: 'overview' };
}


function onlyPendingItems(list: any[]): any[] {
  if (!Array.isArray(list)) return [];
  return list.filter((item) => {
    const statusVal = String(item?.status ?? item?.new_status ?? '').trim().toLowerCase();
    if (statusVal) return statusVal === 'pending';
    const text = String(item?.title ?? item?.message ?? item?.description ?? '').toLowerCase();
    if (text.includes('accepted') || text.includes('approved') || text.includes('rejected') || text.includes('completed')) {
      return false;
    }
    return text.includes('pending');
  });
}

function serviceBucketForPending(item: any): { key: string; label: string; section: SectionId } {
  const hay = [
    item?.table,
    item?.type,
    item?.category,
    item?.service,
    item?.title,
    item?.message,
    item?.description
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (hay.includes('labour_request') || hay.includes('labour request') || hay.includes('labour rent') || hay.includes('booking')) {
    return { key: 'labour_requests', label: 'Labour Rent Requests', section: 'labour_requests' };
  }
  if (hay.includes('labour_registration') || hay.includes('labour registration') || hay.includes('registered labour')) {
    return { key: 'labour_registrations', label: 'Labour Registrations', section: 'labour_registrations' };
  }
  if (hay.includes('building_contract') || hay.includes('building contract')) {
    return { key: 'building_contracts', label: 'Building Contracts', section: 'building_contracts' };
  }
  if (hay.includes('contract_work') || hay.includes('contract work')) {
    return { key: 'contract_work_requests', label: 'Contract Base Services', section: 'contract_work_requests' };
  }
  if (hay.includes('service_request') || hay.includes('service request')) {
    return { key: 'service_requests', label: 'Contract Base Services', section: 'service_requests' };
  }
  if (hay.includes('contact')) {
    return { key: 'contact_enquiries', label: 'Contact Enquiries', section: 'contact_enquiries' };
  }
  return { key: 'other', label: 'Pending Requests', section: 'overview' };
}


function isOngoingOrWorkingProject(proj: any): boolean {
  const status = String(
    proj?.status ?? proj?.project_status ?? proj?.current_status ?? proj?.state ?? ''
  )
    .trim()
    .toLowerCase();
  return (
    status === 'ongoing' ||
    status === 'working' ||
    status === 'running' ||
    status === 'in progress' ||
    status.includes('ongoing') ||
    status.includes('working') ||
    status.includes('running') ||
    status.includes('progress')
  );
}

const NAV_ITEMS: { id: SectionId; label: string; icon: any }[] = [
  { id: 'overview', label: '1. Overview', icon: LayoutDashboard },
  { id: 'labour_registrations', label: '2. Labour Rent & Registration', icon: Users },
  { id: 'my_managers', label: '3. My Managers', icon: UserCog },
  { id: 'my_labours', label: '3b. My Labours & KYC', icon: HardHat },
  { id: 'manage_labour', label: '4. Manage Labour', icon: HardHat },
  { id: 'building_contracts', label: '5. Building Contracts', icon: Building2 },
  { id: 'contract_work_requests', label: '6. Contract Base Services', icon: FileCheck2 },
  { id: 'contact_enquiries', label: '8. Contact Enquiries', icon: Mail },
  { id: 'manage_projects', label: '9. Manage Projects', icon: FolderKanban },
  { id: 'quotations', label: '10. Quotations', icon: FileText },
  { id: 'settings', label: '11. Website Settings', icon: Settings }
];

function parseLabourRequestMembers(raw: unknown): { name: string; role: string }[] {
  if (!raw) return [];
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      return [];
    }
  }
  return list
    .map((m) => {
      if (typeof m === 'string') {
        return { name: m.trim(), role: 'Worker' };
      }
      if (m && typeof m === 'object') {
        const obj = m as { name?: unknown; role?: unknown };
        return {
          name: String(obj.name ?? '').trim(),
          role: String(obj.role ?? 'Worker').trim() || 'Worker'
        };
      }
      return { name: '', role: 'Worker' };
    })
    .filter((m) => Boolean(m.name));
}

const CustomerContactCell: React.FC<{ phone: unknown }> = ({ phone }) => {
  const raw = String(phone ?? '').trim();
  const digits = raw.replace(/[^+\d]/g, '');
  const telHref = digits ? `tel:${digits}` : '';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold text-[#14283F]">{raw || '�'}</span>
      {telHref && (
        <a
          href={`https://wa.me/${digits.replace(/^\+/, '').length === 10 ? '91' + digits.replace(/^\+/, '') : digits.replace(/^\+/, '')}?text=${encodeURIComponent(`Hello, regarding your enquiry / labour request with Adesh Enterprises (${raw}).`)}`}
          target="_blank"
          rel="noopener noreferrer"
          title={`Message ${raw} on WhatsApp`}
          className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white transition hover:bg-emerald-700"
        >
          <span>Msg</span>
        </a>
      )}
    </div>
  );
};

const LabourRequestTeamCell: React.FC<{ row: any }> = ({ row }) => {
  const [open, setOpen] = useState(false);
  const [teamInfo, setTeamInfo] = useState<{ name: string; members: { name: string; role: string }[]; workerCount?: number } | null>(null);

  const safeRow = row && typeof row === 'object' ? row : {};
  const directName = String(safeRow.team_name ?? safeRow.contractor_name ?? '').trim();
  const directMembers = parseLabourRequestMembers(safeRow.team_members);

  const loadTeamDetails = async () => {
    if (!safeRow.team_id || teamInfo) return;
    try {
      const res = await api.get('/public/labour-teams');
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      const found = list.find((t: any) => Number(t.id) === Number(safeRow.team_id));
      if (found) {
        setTeamInfo({
          name: String(found.contractor_name || '').trim(),
          members: parseLabourRequestMembers(found.team_members),
          workerCount: Number(found.available_labourers || 0) || undefined
        });
      }
    } catch {
      // Ignore lookup failure; fallback label still renders
    }
  };

  useEffect(() => {
    if (safeRow.team_id && !directName) {
      loadTeamDetails();
    }
  }, [safeRow.team_id, directName]);

  const displayName =
    directName ||
    teamInfo?.name ||
    (safeRow.team_id ? `Team #${safeRow.team_id}` : 'Any Team');

  const members = directMembers.length > 0 ? directMembers : (teamInfo?.members || []);
  const crewCount = safeRow.team_worker_count || teamInfo?.workerCount;

  const handleToggleMembers = async () => {
    const next = !open;
    setOpen(next);
    if (next && safeRow.team_id && members.length === 0) {
      await loadTeamDetails();
    }
  };

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-extrabold text-[#14283F]">{displayName}</p>
      <button
        type="button"
        onClick={handleToggleMembers}
        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-[#14283F] hover:border-[#F28C28] hover:bg-amber-50/70"
      >
        <span>{open ? 'Hide Members' : 'Members'}</span>
      </button>
      {open && (
        <div className="mt-1.5 min-w-[165px] space-y-1 rounded-lg border border-slate-200 bg-slate-50 p-2 text-[11px]">
          {members.length === 0 ? (
            <span className="text-slate-500">
              {crewCount ? `${crewCount} workers in crew` : 'No individual members listed.'}
            </span>
          ) : (
            members.map((m, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-2 rounded bg-white px-2 py-1 text-[#14283F]"
              >
                <span className="font-semibold">
                  {idx + 1}. {m.name}
                </span>
                <span className="text-[10px] text-slate-500">{m.role}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
/* === LABOUR REQUEST CELL HELPERS END === */
export const OwnerDashboardPage: React.FC = () => {
  const { adminUser, logoutOwner } = useApp();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<SectionId>('overview');
  const activeTab = activeSection;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overview, setOverview] = useState<any>(null);
  const [ongoingProjects, setOngoingProjects] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [quotePrefill, setQuotePrefill] = useState<any>(null);

  const loadOverview = async () => {
    try {
      const [ovRes, notifRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/notifications')
      ]);
      setOverview(ovRes.data);
      setNotifications(notifRes.data?.data || []);
    } catch (_) {}
  };

  useEffect(() => {
    loadOverview();
  }, [activeSection]);

  useEffect(() => {
    if (activeSection !== 'overview') return;
    let active = true;
    const loadProjects = async () => {
      try {
        const res = await api.get('/admin/projects');
        const raw = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.data?.projects)
          ? res.data.projects
          : Array.isArray(res?.data)
          ? res.data
          : [];
        if (active) {
          setOngoingProjects(raw.filter(isOngoingOrWorkingProject));
        }
      } catch {
        if (active) setOngoingProjects([]);
      }
    };
    loadProjects();
    return () => {
      active = false;
    };
  }, [activeSection]);


  const handleLogout = () => {
    logoutOwner();
    navigate('/owner/login');
  };

  const markAllNotificationsRead = async () => {
    await api.put('/admin/notifications/mark-read', {});
    loadOverview();
  };

  const openQuotationBuilder = (record: any) => {
    setQuotePrefill(record);
    setActiveSection('quotations');
  };

  return (
    <div className="flex min-h-screen bg-[#F4F6F8]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-[#14283F] text-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F28C28] text-white">
              <HardHat className="h-6 w-6" />
            </div>
            <div>
              <span className="block font-heading text-base font-extrabold tracking-tight">ADESH ENTERPRISES</span>
              <span className="block text-[11px] text-[#F28C28]">Owner Admin Console</span>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveSection(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-xs font-semibold transition ${
                  active
                    ? 'bg-[#F28C28] text-white shadow'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl bg-rose-600/20 px-4 py-2.5 text-xs font-bold text-rose-300 transition hover:bg-rose-600 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            <span>12. Logout</span>
          </button>
          <button type="button" onClick={()=>navigate("/")} className="mt-2 flex w-full items-center gap-3 rounded-xl border border-teal-400/35 bg-teal-500/15 px-4 py-2.5 text-xs font-bold text-teal-200 transition hover:bg-teal-500/25">
            <span>Client Side</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 border-t-4 border-t-blue-700 bg-gradient-to-br from-blue-50 via-white to-sky-50/70 px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-[#14283F] hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-heading text-base font-extrabold text-[#14283F] sm:text-lg">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifPanel(!showNotifPanel)}
                className="relative rounded-xl border border-slate-200 p-2.5 text-[#14283F] hover:bg-slate-50"
              >
                <Bell className="h-5 w-5" />
                {overview?.stats?.unreadNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#F28C28] text-[10px] font-bold text-white">
                    {overview.stats.unreadNotifications}
                  </span>
                )}
              </button>

              {showNotifPanel && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200/80 border-t-4 border-t-teal-600 bg-gradient-to-br from-teal-50 via-white to-cyan-50/70 p-4 shadow-2xl">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-extrabold uppercase text-[#14283F]">Notifications</span>
                    <button onClick={markAllNotificationsRead} className="text-[11px] font-bold text-[#F28C28] hover:underline">
                      Mark all read
                    </button>
                  </div>
                  <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-400">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-lg p-2.5 text-xs ${n.is_read ? 'bg-slate-50' : 'bg-amber-50/70 font-medium'}`}
                        >
                          <p className="font-bold text-[#14283F]">{n.title}</p>
                          <p className="mt-0.5 text-slate-600">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold text-[#14283F]">{adminUser?.full_name || 'Owner'}</p>
              <p className="text-[11px] text-slate-500">{adminUser?.email}</p>
            </div>
          </div>
        </header>

        {/* Section Content */}
        <main className="flex-1 p-4 sm:p-8">
          {activeSection === 'overview' && (
            <div className="space-y-8">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: 'Building Contracts',
                    total: overview?.stats?.buildingContracts?.total || 0,
                    sub: `${overview?.stats?.buildingContracts?.pending || 0} Pending`,
                    onClick: () => setActiveSection('building_contracts')
                  },
                  {
                    label: 'Labour Rent Requests',
                    total: overview?.stats?.labourRequests?.total || 0,
                    sub: `${overview?.stats?.labourRequests?.pending || 0} Pending`,
                    onClick: () => setActiveSection('labour_requests')
                  },
                  {
                    label: 'Labour Registrations',
                    total: overview?.stats?.labourRegistrations?.total || 0,
                    sub: `${overview?.stats?.labourRegistrations?.pending || 0} Awaiting Approval`,
                    onClick: () => setActiveSection('labour_registrations')
                  },
                  {
                    label: 'Other Service Requests',
                    total: overview?.stats?.serviceRequests?.total || 0,
                    sub: `${overview?.stats?.serviceRequests?.pending || 0} Pending`,
                    onClick: () => setActiveSection('service_requests')
                  },
                  {
                    label: 'Contract Work Requests',
                    total: overview?.stats?.contractWorkRequests?.total || 0,
                    sub: `${overview?.stats?.contractWorkRequests?.pending || 0} Pending`,
                    onClick: () => setActiveSection('contract_work_requests')
                  },
                  {
                    label: 'Contact Enquiries',
                    total: overview?.stats?.contactEnquiries?.total || 0,
                    sub: `${overview?.stats?.contactEnquiries?.pending || 0} Unread`,
                    onClick: () => setActiveSection('contact_enquiries')
                  },
                  {
                    label: 'Completed Projects',
                    total: overview?.stats?.projects?.total || 0,
                    sub: 'Live in Public Gallery',
                    onClick: () => setActiveSection('manage_projects')
                  },
                  {
                    label: 'Quotations Issued',
                    total: overview?.stats?.quotations?.total || 0,
                    sub: `₹${Number(overview?.stats?.quotations?.total_value || 0).toLocaleString('en-IN')} Total`,
                    onClick: () => setActiveSection('quotations')
                  }
                ].map((card) => (
                  <button
                    key={card.label}
                    onClick={card.onClick}
                    className="rounded-2xl border border-slate-200/80 border-t-4 border-t-rose-500 bg-gradient-to-br from-rose-50 via-white to-orange-50/60 p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#F28C28]"
                  >
                    <p className="text-xs font-bold uppercase text-slate-500">{card.label}</p>
                    <p className="mt-2 font-heading text-3xl font-extrabold tracking-tight tabular-nums text-[#14283F]">{card.total}</p>
                    <p className="mt-1 text-xs font-semibold text-[#F28C28]">{card.sub}</p>
                  </button>
                ))}
              </div>

                        
          {/* Assigned, Live & Completed Projects */}
          <div className="rounded-2xl border border-teal-200/80 border-t-4 border-t-teal-600 bg-gradient-to-br from-blue-50/40 via-white to-teal-50/40 p-6 shadow-md">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-heading text-lg font-extrabold text-[#14283F]">Current & Ongoing Projects</h3>
                <p className="text-xs text-slate-500">Assigned & live site projects alongside completed project records</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('manage_projects')}
                className="rounded-lg bg-[#14283F] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1e3a5c]"
              >
                9. Manage Projects
              </button>
            </div>

            {ongoingProjects.length === 0 ? (
              <p className="text-xs text-slate-500">No projects with status "Ongoing" or "Working" right now.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {ongoingProjects.map((proj: any, idx: number) => (
                  <div key={proj?.id ?? idx} className="flex flex-col justify-between rounded-2xl border border-blue-200/80 border-t-4 border-t-blue-700 bg-gradient-to-b from-sky-50/50 via-white to-teal-50/30 p-4 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-bold text-[#14283F]">
                          {proj?.title || proj?.project_name || proj?.name || `Project #${proj?.id ?? idx + 1}`}
                        </h4>
                        <span className="shrink-0 rounded-full bg-gradient-to-r from-teal-100 to-rose-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-slate-800 ring-1 ring-teal-300/60">
                          {String(proj?.status ?? proj?.project_status ?? 'Ongoing')}
                        </span>
                      </div>

                      <p className="mt-1.5 text-xs font-medium text-slate-700">
                        {[
                          proj?.work_type || proj?.category,
                          proj?.project_type,
                          proj?.location ? `Site: ${proj.location}` : null,
                        ]
                          .filter(Boolean)
                          .join(' • ') || 'Project details available'}
                      </p>

                      <div className="mt-2.5 space-y-1 rounded-lg border border-slate-200/80 bg-white p-2.5 text-[11px] text-slate-600">
                        <p>
                          <span className="font-semibold text-[#14283F]">Manager:</span>{' '}
                          {proj?.manager_name || proj?.assigned_manager_name || proj?.site_manager_name || 'Not assigned yet'}
                        </p>
                        <p>
                          <span className="font-semibold text-[#14283F]">Manager Location:</span>{' '}
                          {proj?.manager_location ||
                            proj?.manager_city ||
                            proj?.assigned_manager_location ||
                            proj?.site_manager_location ||
                            proj?.location ||
                            'Not specified'}
                        </p>
                        {(proj?.days_taken || proj?.estimated_value || proj?.completion_date) && (
                          <p className="text-[11px] text-slate-500">
                            {[
                              proj?.days_taken ? `${proj.days_taken} days` : null,
                              proj?.estimated_value ? `Est. ₹${Number(proj.estimated_value).toLocaleString('en-IN')}` : null,
                              proj?.completion_date ? `Target: ${String(proj.completion_date).slice(0, 10)}` : null,
                            ]
                              .filter(Boolean)
                              .join(' • ')}
                          </p>
                        )}
                      </div>
                    </div>

                    {proj?.id && (
                      <div className="mt-3 flex items-center justify-end border-t border-slate-200/70 pt-2.5">
                        <a
                          href={`/projects/${proj.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-[#14283F] underline hover:text-[#F28C28]"
                        >
                          View Project
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

            </div>
        )}

          {activeSection === 'labour_requests' && (
            <section className="space-y-4">
              <div className="border-b border-slate-200 pb-2">
                <h3 className="font-heading text-xl font-extrabold text-[#14283F]">Labour Rent Requests</h3>
              </div>
              <RecordsManagerSection
                table="labour_requests"
                title="Labour Rent Request"
                subtitle="Manage customer requests for hiring labour on rent."
                onCreateQuotation={openQuotationBuilder}
                columns={[
                  { key: 'customer_name', label: 'Customer Name' },
                  { key: 'phone', label: 'Contact Number', render: (r) => <CustomerContactCell phone={r?.phone} /> },
                  { key: 'work_location', label: 'Field Location' },
                  { key: 'work_type', label: 'Work Type' },
                  { key: 'duration_days', label: 'Booking Days' },
                  {
                    key: 'team_name',
                    label: 'Team Name',
                    render: (r) => <LabourRequestTeamCell row={r} />
                  }
                ]}
              />
            </section>
          )}

          {activeSection === 'labour_registrations' && (
            <section className="space-y-4">
              <div className="border-b border-slate-200 pb-2">
                <h3 className="font-heading text-xl font-extrabold text-[#14283F]">Registered Labour</h3>
              </div>
              <RecordsManagerSection
                table="labour_registrations"
                title="Registered Labour"
                subtitle="Approve or review workers who registered to join Adesh Enterprises."
                columns={[
                  { key: 'name', label: 'Worker Name' },
                  { key: 'contact_number', label: 'Contact' },
                  { key: 'location', label: 'Location' },
                  { key: 'specialization', label: 'Specialization' },
                  { key: 'experience_years', label: 'Exp (Yrs)' }
                ]}
              />
            </section>
          )}


          {activeSection === 'my_managers' && <MyManagersSection />}

          {activeSection === 'my_labours' && <MyLaboursSection />}

          {activeSection === 'manage_labour' && <ManageLabourSection />}

          {activeSection === 'building_contracts' && (
            <RecordsManagerSection
              table="building_contracts"
              title="Whole Building Contracts"
              subtitle="Turnkey With-Material and Without-Material building construction proposals."
              onCreateQuotation={openQuotationBuilder}
              columns={[
                { key: 'reference_code', label: 'Ref ID' },
                { key: 'contract_mode', label: 'Mode' },
                { key: 'name', label: 'Client' },
                { key: 'contact', label: 'Contact' },
                { key: 'site_location', label: 'Location' },
                { key: 'area_sqft', label: 'Sq.Ft' },
                { key: 'building_type', label: 'Type' }
              ]}
            />
          )}

          {(activeSection === 'contract_work_requests' || activeSection === 'service_requests') && (
            <RecordsManagerSection
              table="contract_work_requests"
              mergeTable="service_requests"
              title="Contract Base Services"
              subtitle="Merged Contract Work Requests and Other Service Requests in a single view."
              showCategoryFilter
              onCreateQuotation={openQuotationBuilder}
              columns={[
                { key: 'reference_code', label: 'Ref ID' },
                { key: '_request_kind', label: 'Service Type' },
                { key: '_party_name', label: 'Client / Customer' },
                { key: '_contact_info', label: 'Contact' },
                { key: '_work_or_service', label: 'Work / Service' },
                { key: 'site_location', label: 'Location' },
                { key: '_budget_or_scope', label: 'Budget / Scope' }
              ]}
            />
          )}

          {activeSection === 'contact_enquiries' && (
            <RecordsManagerSection
              table="contact_enquiries"
              title="Contact Enquiries"
              subtitle="General enquiries submitted via the Contact Us page."
              columns={[
                { key: 'name', label: 'Name' },
                { key: 'contact_number', label: 'Phone' },
                { key: 'location', label: 'Location' },
                { key: 'motive', label: 'Motive' },
                { key: 'message', label: 'Message', render: (r) => <span className="line-clamp-1 max-w-xs">{r.message}</span> }
              ]}
            />
          )}

          {activeSection === 'manage_projects' && <ManageProjectsSection />}

          {activeSection === 'quotations' && <QuotationsSection prefillData={quotePrefill} />}

          {activeSection === 'settings' && <WebsiteSettingsSection />}
        </main>
      </div>
    </div>
  );
};
