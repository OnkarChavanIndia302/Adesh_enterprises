import React, { useEffect, useState } from 'react';
import { Users, UserPlus, MapPin, IndianRupee, CheckCircle2, Briefcase, ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '../../api/client';
import { LabourTeam } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

function parseTeamMembers(raw: any): { name: string; role: string }[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((m) => (typeof m === 'string' ? { name: m, role: 'Worker' } : { name: m?.name || '', role: m?.role || 'Worker' })).filter((m) => m.name);
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parseTeamMembers(parsed) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export const LabourServicesPage: React.FC = () => {
  const [expandedRosterId, setExpandedRosterId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'rent' | 'add'>('rent');
  const [teams, setTeams] = useState<LabourTeam[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(true);

  // ADD LABOUR state
  const [regForm, setRegForm] = useState({
    name: '',
    contact_number: '',
    address: '',
    location: '',
    specialization: 'Mason / Brickwork',
    experience_years: ''
  });
  const [regSubmitting, setRegSubmitting] = useState(false);
  const [regSuccess, setRegSuccess] = useState('');
  const [aadhaarFile, setAadhaarFile] = useState<File | null>(null);
  const [passbookFile, setPassbookFile] = useState<File | null>(null);

  // TAKE LABOUR ON RENT state
  const [rentForm, setRentForm] = useState({
    team_id: '',
    customer_name: '',
    phone: '',
    work_location: '',
    labour_count: '4',
    work_type: 'RCC & Masonry Work',
    start_date: '',
    duration_days: '7'
  });
  const [rentSubmitting, setRentSubmitting] = useState(false);
  const [rentSuccess, setRentSuccess] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    api.get('/public/labour-teams')
      .then((res) => setTeams(res.data?.data || []))
      .catch(() => {})
      .finally(() => setLoadingTeams(false));
  }, []);

  const handleSelectTeam = (team: LabourTeam) => {
    setRentForm((prev) => ({
      ...prev,
      team_id: String(team.id),
      work_type: team.specialization
    }));
    const el = document.getElementById('rent-booking-form');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const submitAddLabour = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    setErrorMsg('');
    setRegSuccess('');
    setRegSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('name', regForm.name);
      payload.append('contact_number', regForm.contact_number);
      payload.append('address', regForm.address);
      payload.append('location', regForm.location);
      payload.append('specialization', regForm.specialization);
      payload.append('experience_years', String(regForm.experience_years));
      if (aadhaarFile) payload.append('aadhaar_file', aadhaarFile);
      if (passbookFile) payload.append('passbook_file', passbookFile);

      const res = await api.post('/public/labour/register', payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setRegSuccess(res.data.message);
      setRegForm({
        name: '',
        contact_number: '',
        address: '',
        location: '',
        specialization: 'Mason / Brickwork',
        experience_years: ''
      });
      setAadhaarFile(null);
      setPassbookFile(null);
      formEl.reset();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to submit registration.');
    } finally {
      setRegSubmitting(false);
    }
  };

  const submitRentLabour = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setRentSuccess('');
    setRentSubmitting(true);
    try {
      const res = await api.post('/public/labour/rent', rentForm);
      setRentSuccess(res.data.message);
      setRentForm({
        team_id: '',
        customer_name: '',
        phone: '',
        work_location: '',
        labour_count: '4',
        work_type: 'RCC & Masonry Work',
        start_date: '',
        duration_days: '7'
      });
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to submit labour booking.');
    } finally {
      setRentSubmitting(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <section className="bg-[#14283F] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <span className="text-xs font-bold uppercase tracking-widest text-[#F28C28]">Manpower & Workforce Portal</span>
          <h1 className="mt-2 font-heading text-3xl font-extrabold sm:text-5xl">Labour Services</h1>
          <p className="mt-3 max-w-2xl text-slate-300">
            Rent experienced construction labour teams for your site or register yourself as a skilled worker with Adesh Enterprises.
          </p>

          {/* Two Option Switcher */}
          <div className="mt-8 inline-flex rounded-xl bg-white/10 p-1.5 backdrop-blur">
            <button
              onClick={() => { setActiveTab('rent'); setErrorMsg(''); }}
              className={`flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold transition ${
                activeTab === 'rent' ? 'bg-[#F28C28] text-white shadow' : 'text-slate-200 hover:text-white'
              }`}
            >
              <Users className="h-4 w-4" /> Take Labour on Rent
            </button>
            <button
              onClick={() => { setActiveTab('add'); setErrorMsg(''); }}
              className={`flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold transition ${
                activeTab === 'add' ? 'bg-[#F28C28] text-white shadow' : 'text-slate-200 hover:text-white'
              }`}
            >
              <UserPlus className="h-4 w-4" /> Add Labour (Worker Registration)
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {errorMsg && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
            {errorMsg}
          </div>
        )}

        {activeTab === 'rent' ? (
          <div className="space-y-12">
            {/* Available Labour Teams Directory */}
            <div>
              <h2 className="font-heading text-2xl font-extrabold text-[#14283F]">
                Available Contractor Teams & Skilled Crews
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Browse live availability and daily rates, or submit a custom booking request below.
              </p>

              {loadingTeams ? (
                <p className="mt-6 text-sm text-slate-500">Loading available labour teams...</p>
              ) : (
                <div className="mt-6 grid gap-6 md:grid-cols-2">
                  {teams.map((team) => (
                    <div key={team.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-heading text-lg font-bold text-[#14283F]">{team.contractor_name}</h3>
                          <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                            <MapPin className="h-3.5 w-3.5 text-[#F28C28]" /> {team.location}
                          </p>
                        </div>
                        {(() => {
                          const booked = ['booked', 'already booked', 'unavailable'].includes(
                            String(team.availability || '').trim().toLowerCase()
                          );
                          return booked ? (
                            <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-extrabold text-rose-700">
                              Already Booked
                            </span>
                          ) : (
                            <StatusBadge status={team.availability} />
                          );
                        })()}
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-[#F4F6F8] p-3.5 text-center">
                        <div>
                          <p className="text-[11px] font-semibold uppercase text-slate-500">Available</p>
                          <p className="mt-0.5 font-heading text-base font-extrabold text-[#14283F]">
                            {team.available_labourers} Workers
                          </p>
                        </div>
                        <div className="border-x border-slate-200 px-2">
                          <p className="text-[11px] font-semibold uppercase text-slate-500">Specialization</p>
                          <p className="mt-0.5 text-xs font-bold text-[#14283F]">{team.specialization}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase text-slate-500">Rate / Day</p>
                          <p className="mt-0.5 flex items-center justify-center font-heading text-base font-extrabold text-[#F28C28]">
                            <IndianRupee className="h-3.5 w-3.5" />{team.daily_rate}
                          </p>
                        </div>
                      </div>

                      {team.description && (
                        <p className="mt-3 text-xs leading-relaxed text-slate-600">{team.description}</p>
                      )}

                      {(() => {
                        const roster = parseTeamMembers((team as any).team_members);
                        if (roster.length === 0) return null;
                        const isOpen = expandedRosterId === team.id;
                        return (
                          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                            <button
                              type="button"
                              onClick={() => setExpandedRosterId(isOpen ? null : team.id)}
                              className="flex w-full items-center justify-between text-left text-xs font-bold text-[#14283F]"
                            >
                              <span className="flex items-center gap-1.5">
                                <Users className="h-3.5 w-3.5 text-[#F28C28]" />
                                View {roster.length} Team Members
                              </span>
                              {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </button>
                            {isOpen && (
                              <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                                {roster.map((member, i) => (
                                  <div key={i} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs">
                                    <span className="font-semibold text-[#14283F]">{i + 1}. {member.name}</span>
                                    <span className="text-[11px] text-slate-500">{member.role}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {(() => {
                        const booked = ['booked', 'already booked', 'unavailable'].includes(
                          String(team.availability || '').trim().toLowerCase()
                        );
                        return booked ? (
                          <button
                            type="button"
                            disabled
                            className="mt-4 w-full cursor-not-allowed rounded-xl bg-slate-200 py-2.5 text-xs font-bold text-slate-500"
                          >
                            Already Booked
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSelectTeam(team)}
                            className="btn-navy mt-4 w-full py-2.5 text-xs"
                          >
                            Book This Team
                          </button>
                        );
                      })()}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Labour Rent Booking Form */}
            <div id="rent-booking-form" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-10">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F28C28] text-white">
                  <Briefcase className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="font-heading text-2xl font-extrabold text-[#14283F]">Take Labour on Rent â€” Booking Form</h2>
                  <p className="text-sm text-slate-500">Specify required worker count, site location, and duration.</p>
                </div>
              </div>

              {rentSuccess && (
                <div className="mt-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <span>{rentSuccess}</span>
                </div>
              )}

              {(() => {
                const selectedTeam = teams.find((t) => String(t.id) === String(rentForm.team_id));
                const roster = selectedTeam ? parseTeamMembers((selectedTeam as any).team_members) : [];
                if (!selectedTeam || roster.length === 0) return null;
                return (
                  <div className="mt-5 rounded-xl border border-[#F28C28]/40 bg-[#F28C28]/5 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#14283F]">
                      Assigned Workers in {selectedTeam.contractor_name} ({roster.length}):
                    </p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                      {roster.map((m, idx) => (
                        <div key={idx} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs">
                          <span className="font-semibold text-[#14283F]">{idx + 1}. {m.name}</span>
                          <span className="text-[11px] text-slate-500">{m.role}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <form onSubmit={submitRentLabour} className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Preferred Contractor Team (Optional)</label>
                  <select
                    className="input-field"
                    value={rentForm.team_id}
                    onChange={(e) => setRentForm({ ...rentForm, team_id: e.target.value })}
                  >
                    <option value="">-- Any Available Team --</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.contractor_name} ({t.specialization} - â‚¹{t.daily_rate}/day)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Customer Name *</label>
                  <input
                    required
                    type="text"
                    className="input-field"
                    placeholder="Enter your full name"
                    value={rentForm.customer_name}
                    onChange={(e) => setRentForm({ ...rentForm, customer_name: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Phone Number *</label>
                  <input
                    required
                    type="tel"
                    className="input-field"
                    placeholder="+91 98XXXXXXXX"
                    value={rentForm.phone}
                    onChange={(e) => setRentForm({ ...rentForm, phone: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Work Location *</label>
                  <input
                    required
                    type="text"
                    className="input-field"
                    placeholder="Site address / area / city"
                    value={rentForm.work_location}
                    onChange={(e) => setRentForm({ ...rentForm, work_location: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Labour Count *</label>
                  <input
                    required
                    type="number"
                    min={1}
                    max={200}
                    className="input-field"
                    value={rentForm.labour_count}
                    onChange={(e) => setRentForm({ ...rentForm, labour_count: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Work Type *</label>
                  <select
                    className="input-field"
                    value={rentForm.work_type}
                    onChange={(e) => setRentForm({ ...rentForm, work_type: e.target.value })}
                  >
                    <option>RCC & Masonry Work</option>
                    <option>General Construction Helpers</option>
                    <option>Bar Bending & Shuttering</option>
                    <option>Interior & Exterior Painting</option>
                    <option>Plumbing & Tile Fitting</option>
                    <option>Electrical & Light Fitting</option>
                    <option>Excavation & Demolition</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Start Date *</label>
                  <input
                    required
                    type="date"
                    className="input-field"
                    value={rentForm.start_date}
                    onChange={(e) => setRentForm({ ...rentForm, start_date: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Duration (in Days) *</label>
                  <input
                    required
                    type="number"
                    min={1}
                    className="input-field"
                    placeholder="e.g. 15"
                    value={rentForm.duration_days}
                    onChange={(e) => setRentForm({ ...rentForm, duration_days: e.target.value })}
                  />
                </div>

                <div className="sm:col-span-2">
                  <button type="submit" disabled={rentSubmitting} className="btn-primary w-full sm:w-auto">
                    {rentSubmitting ? 'Submitting Booking...' : 'Confirm Labour Rent Request'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : (
          /* ADD LABOUR FORM */
          <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-10">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#14283F] text-[#F28C28]">
                <UserPlus className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-heading text-2xl font-extrabold text-[#14283F]">Add Labour â€” Worker Registration</h2>
                <p className="text-sm text-slate-500">Join Adesh Enterprises' verified construction workforce network.</p>
              </div>
            </div>

            {regSuccess && (
              <div className="mt-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                <span>{regSuccess}</span>
              </div>
            )}

            <form onSubmit={submitAddLabour} className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Full Name *</label>
                <input
                  required
                  type="text"
                  className="input-field"
                  placeholder="Worker / Mistri full name"
                  value={regForm.name}
                  onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Contact Number *</label>
                <input
                  required
                  type="tel"
                  className="input-field"
                  placeholder="+91 98XXXXXXXX"
                  value={regForm.contact_number}
                  onChange={(e) => setRegForm({ ...regForm, contact_number: e.target.value })}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Full Residential Address *</label>
                <input
                  required
                  type="text"
                  className="input-field"
                  placeholder="House/Chawl No., Street, Landmark, Pin Code"
                  value={regForm.address}
                  onChange={(e) => setRegForm({ ...regForm, address: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Preferred Work Location / City *</label>
                <input
                  required
                  type="text"
                  className="input-field"
                  placeholder="e.g. Pune, Mumbai, Nashik"
                  value={regForm.location}
                  onChange={(e) => setRegForm({ ...regForm, location: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Specialization *</label>
                <select
                  className="input-field"
                  value={regForm.specialization}
                  onChange={(e) => setRegForm({ ...regForm, specialization: e.target.value })}
                >
                  <option>Mason / Brickwork</option>
                  <option>RCC / Bar Bender / Shuttering</option>
                  <option>Construction Helper / Bigari</option>
                  <option>Tile & Granite Fitter</option>
                  <option>Painter & Putty Specialist</option>
                  <option>Electrician & Light Fitter</option>
                  <option>Plumber</option>
                  <option>CCTV Technician</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Experience (in Years) *</label>
                <input
                  required
                  type="number"
                  min={0}
                  max={50}
                  className="input-field"
                  placeholder="e.g. 5"
                  value={regForm.experience_years}
                  onChange={(e) => setRegForm({ ...regForm, experience_years: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Aadhaar Card (Image or PDF) *</label>
                <input
                  required
                  type="file"
                  name="aadhaar_file"
                  accept="image/*,.pdf"
                  className="input-field"
                  onChange={(e) => setAadhaarFile(e.target.files?.[0] || null)}
                />
                {aadhaarFile && <p className="mt-1 text-xs text-slate-600">Selected: {aadhaarFile.name}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Bank Passbook (Image or PDF) *</label>
                <input
                  required
                  type="file"
                  name="passbook_file"
                  accept="image/*,.pdf"
                  className="input-field"
                  onChange={(e) => setPassbookFile(e.target.files?.[0] || null)}
                />
                {passbookFile && <p className="mt-1 text-xs text-slate-600">Selected: {passbookFile.name}</p>}
              </div>

              <div className="sm:col-span-2">
                <button type="submit" disabled={regSubmitting} className="btn-primary w-full sm:w-auto">
                  {regSubmitting ? 'Registering...' : 'Submit Labour Registration'}
                </button>
              </div>
            </form>
          </div>
        )}
      </section>
    </div>
  );
};


