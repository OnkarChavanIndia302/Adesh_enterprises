import React, { useEffect, useState } from 'react';
import { Search, Eye, Trash2, CheckCircle, XCircle, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { api } from '../../api/client';
import { StatusBadge } from '../StatusBadge';
import { RequestStatus } from '../../types';

interface ColumnDef {
  key: string;
  label: string;
  render?: (row: any) => React.ReactNode;
}

interface Props {
  table:
    | 'labour_registrations'
    | 'labour_requests'
    | 'building_contracts'
    | 'contract_work_requests'
    | 'service_requests'
    | 'contact_enquiries';
  title: string;
  subtitle: string;
  columns: ColumnDef[];
  showCategoryFilter?: boolean;
  mergeTable?: 'service_requests' | 'contract_work_requests';
  onCreateQuotation?: (row: any) => void;
}

const ALL_STATUSES: RequestStatus[] = [
  'Pending',
  'Under Review',
  'Accepted',
  'Rejected',
  'In Progress',
  'Completed'
];


function buildWhatsAppEnquiryHref(row: any): string {
  const rawDigits = String(row?.contact_number ?? row?.phone ?? row?.mobile ?? row?.whatsapp ?? '').replace(/\D/g, '');
  const phone =
    rawDigits.length === 10
      ? `91${rawDigits}`
      : rawDigits.length > 10 && rawDigits.startsWith('0')
        ? `91${rawDigits.slice(1)}`
        : rawDigits;
  if (!phone) return '';
  const name = row?.name || row?.full_name || 'there';
  const motive = row?.motive || row?.subject || 'your enquiry';
  const location = row?.location ? ` (${row.location})` : '';
  const text = encodeURIComponent(
    `Hello ${name}, thank you for contacting Adesh Enterprises regarding ${motive}${location}. We have accepted your enquiry and would like to connect with you.`
  );
  return `https://wa.me/${phone}?text=${text}`;
}

export const RecordsManagerSection: React.FC<Props> = ({
  table,
  title,
  subtitle,
  columns,
  showCategoryFilter,
  mergeTable,
  onCreateQuotation
}) => {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Modal state
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [newStatus, setNewStatus] = useState<RequestStatus>('Pending');
  const [adminNotes, setAdminNotes] = useState('');
  const [addToTeams, setAddToTeams] = useState(true);
  const [dailyRate, setDailyRate] = useState('750');
  const [saving, setSaving] = useState(false);

  const normalizeRow = (r: any, src: string) => ({ ...r, _sourceTable: src, _request_kind: src === 'contract_work_requests' ? 'Contract Work Request' : 'Other Service Request', _party_name: r.name || r.customer_name || '-', _contact_info: r.contact || r.contact_number || '-', _work_or_service: r.work_type || r.service_category || '-', _budget_or_scope: r.estimated_budget ?? r.area_or_units ?? '-' }); const fetchRecords = async () => { setLoading(true); try { const params = { page, limit: 10, status: statusFilter, category: categoryFilter, search }; if (mergeTable) { const [r1, r2] = await Promise.all([ api.get('/admin/records/' + table, { params }), api.get('/admin/records/' + mergeTable, { params }) ]); const d1 = (r1.data?.data || []).map((x: any) => normalizeRow(x, table)); const d2 = (r2.data?.data || []).map((x: any) => normalizeRow(x, mergeTable)); const combined = [...d1, ...d2]; setRows(combined); setTotalPages(Math.max(1, Math.ceil(combined.length / 10))); setTotalRecords((r1.data?.pagination?.total || d1.length) + (r2.data?.pagination?.total || d2.length)); } else { const res = await api.get('/admin/records/' + table, { params }); setRows((res.data?.data || []).map((x: any) => normalizeRow(x, table))); setTotalPages(res.data?.pagination?.totalPages || 1); setTotalRecords(res.data?.pagination?.total || 0); } } catch (_) { setRows([]); } finally { setLoading(false); } };

  useEffect(() => {
    setPage(1);
  }, [table, statusFilter, categoryFilter]);

  useEffect(() => {
    fetchRecords();
  }, [table, page, statusFilter, categoryFilter]);

  const openDetails = async (row: any) => {
    setSelectedRecord(row);
    setNewStatus(row.status);
    setAdminNotes(row.admin_notes || '');
    try {
      const res = await api.get(`/admin/records/${row._sourceTable || table}/${row.id}`);
      setHistory(res.data?.history || []);
    } catch (_) {
      setHistory([]);
    }
  };

  const openRegistrationDoc = async (row: any, docKind: 'aadhaar' | 'passbook') => {
    try {
      const res = await api.get(`/admin/records/labour_registrations/${row.id}/kyc-urls`);
      const target = docKind === 'aadhaar' ? res.data?.aadhaar : res.data?.passbook;
      if (!target?.url) {
        alert(`No ${docKind === 'aadhaar' ? 'Aadhaar Card' : 'Bank Passbook'} uploaded by ${row.name}.`);
        return;
      }
      if (target.storage === 's3') {
        window.open(target.url, '_blank', 'noopener,noreferrer');
      } else {
        const fileRes = await api.get(target.url.replace(/^\/api/, ''), { responseType: 'blob' });
        const blobUrl = URL.createObjectURL(fileRes.data);
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Could not open document.');
    }
  };

  const quickStatusUpdate = async (id: number, status: RequestStatus) => {
    try {
      await api.put(`/admin/records/${rows.find((r:any)=>r.id===id)?._sourceTable || table}/${id}/status`, {
        status,
        addToTeams: table === 'labour_registrations' && status === 'Accepted',
        daily_rate: 750
      });
      fetchRecords();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Status update failed');
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    setSaving(true);
    try {
      await api.put(`/admin/records/${selectedRecord._sourceTable || table}/${selectedRecord.id}/status`, {
        status: newStatus,
        admin_notes: adminNotes,
        addToTeams: table === 'labour_registrations' && newStatus === 'Accepted' && addToTeams,
        daily_rate: Number(dailyRate)
      });
      setSelectedRecord(null);
      fetchRecords();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to permanently delete this record?')) return;
    try {
      await api.delete(`/admin/records/${rows.find((r:any)=>r.id===id)?._sourceTable || table}/${id}`);
      fetchRecords();
    } catch (_) {
      alert('Failed to delete record.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200/80 border-l-4 border-l-teal-600 bg-gradient-to-r from-blue-50/90 via-teal-50/75 to-rose-50/75 px-6 py-5 shadow-sm">
        <div>
          <h2 className="font-heading text-2xl font-extrabold tracking-tight bg-gradient-to-r from-blue-900 via-teal-700 to-rose-600 bg-clip-text text-transparent">{title}</h2>
          <p className="text-sm text-slate-500">{subtitle} ({totalRecords} total records)</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-teal-200/80 bg-white/95 p-4 shadow-sm ring-1 ring-slate-900/5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            fetchRecords();
          }}
          className="relative min-w-[240px] flex-1"
        >
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            className="input-field pl-9"
            placeholder="Search by name, phone, reference, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>

        <select
          className="input-field w-auto"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        {showCategoryFilter && (
          <select
            className="input-field w-auto"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Service Categories</option>
            <option value="Home Painting">Home Painting</option>
            <option value="Light Fitting">Light Fitting</option>
            <option value="CCTV Camera Installation">CCTV Camera Installation</option>
            <option value="Home Renovation">Home Renovation</option>
          </select>
        )}

        <button onClick={() => { setPage(1); fetchRecords(); }} className="rounded-xl bg-gradient-to-r from-blue-700 via-teal-600 to-rose-500 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md">
          Apply
        </button>
      </div>

      {/* Data Table */}
      <div className="overflow-hidden rounded-2xl border border-blue-200/80 bg-white shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-teal-200/80 bg-gradient-to-r from-blue-100/85 via-teal-100/80 to-rose-100/80 text-xs font-bold uppercase tracking-wider text-slate-700">
              <tr>
                {columns.map((col) => (
                  <th key={col.key} className="px-4 py-3.5">{col.label}</th>
                ))}
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 [&>tr:nth-child(even)]:bg-sky-50/40">
              {loading ? (
                <tr>
                  <td colSpan={columns.length + 2} className="px-4 py-10 text-center text-slate-500">
                    Loading records...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 2} className="px-4 py-10 text-center text-slate-500">
                    No records found.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-teal-50/75">
                    {columns.map((col) => (
                      <td key={col.key} className="px-4 py-3.5 font-medium text-[#14283F]">
                        {col.render ? col.render(row) : row[col.key]}
                      </td>
                    ))}
                    <td className="px-4 py-3.5">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {table === 'labour_registrations' && (
                          <button
                            onClick={() => openDetails(row)}
                            title="View KYC Documents & Approve"
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-600 hover:text-white"
                          >
                            View Docs
                          </button>
                        )}
                        <button
                          onClick={() => openDetails(row)}
                          title="View Details & Update Status"
                          className="rounded-lg bg-slate-100 p-2 text-[#14283F] hover:bg-[#14283F] hover:text-white"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {row.status === 'Pending' && (
                          <>
                            <button
                              onClick={() => quickStatusUpdate(row.id, 'Accepted')}
                              title="Quick Approve"
                              className="rounded-lg bg-emerald-50 p-2 text-emerald-700 hover:bg-emerald-600 hover:text-white"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => quickStatusUpdate(row.id, 'Rejected')}
                              title="Quick Reject"
                              className="rounded-lg bg-rose-50 p-2 text-rose-700 hover:bg-rose-600 hover:text-white"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        {table === 'contact_enquiries' && buildWhatsAppEnquiryHref(row) && (
                        <a
                          href={buildWhatsAppEnquiryHref(row)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Message on WhatsApp"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          Msg
                        </a>
                      )}
                      <button
                          onClick={() => handleDelete(row.id)}
                          title="Delete Record"
                          className="rounded-lg bg-rose-50 p-2 text-rose-600 hover:bg-rose-600 hover:text-white"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-[#F4F6F8] px-4 py-3 text-xs font-semibold text-slate-600">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Details & Status Update Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h3 className="font-heading text-xl font-extrabold text-[#14283F]">
                Record Details #{selectedRecord.id}
              </h3>
              <button onClick={() => setSelectedRecord(null)} className="rounded-lg p-1.5 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 rounded-xl bg-[#F4F6F8] p-4 text-xs sm:grid-cols-2">
              {Object.entries(selectedRecord).map(([k, v]) => {
                if (['id', 'updated_at', 'aadhaar_s3_key', 'passbook_s3_key'].includes(k)) return null;
                return (
                  <div key={k}>
                    <span className="block font-bold uppercase text-slate-500">{k.replace(/_/g, ' ')}</span>
                    <span className="mt-0.5 block font-semibold text-[#14283F]">{String(v ?? '-')}</span>
                  </div>
                );
              })}
            </div>

            {table === 'labour_registrations' && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#14283F]">
                  Uploaded KYC Documents (Verify Before Approving)
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => openRegistrationDoc(selectedRecord, 'aadhaar')}
                    className={`rounded-lg px-3.5 py-2 text-xs font-bold ${
                      selectedRecord.aadhaar_s3_key
                        ? 'bg-[#14283F] text-white hover:bg-[#1e3a5f]'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {selectedRecord.aadhaar_s3_key ? 'View Aadhaar Card' : 'No Aadhaar Uploaded'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openRegistrationDoc(selectedRecord, 'passbook')}
                    className={`rounded-lg px-3.5 py-2 text-xs font-bold ${
                      selectedRecord.passbook_s3_key
                        ? 'bg-[#F28C28] text-white hover:bg-[#d97719]'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {selectedRecord.passbook_s3_key ? 'View Bank Passbook' : 'No Passbook Uploaded'}
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSaveModal} className="mt-6 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Update Request Status</label>
                <select
                  className="input-field"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as RequestStatus)}
                >
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {table === 'labour_registrations' && newStatus === 'Accepted' && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <label className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                    <input
                      type="checkbox"
                      checked={addToTeams}
                      onChange={(e) => setAddToTeams(e.target.checked)}
                    />
                    Publish approved worker directly to Public "Take Labour on Rent" directory
                  </label>
                  {addToTeams && (
                    <div className="mt-3">
                      <label className="block text-[11px] font-bold uppercase text-emerald-800">Daily Rate (â‚¹)</label>
                      <input
                        type="number"
                        className="input-field mt-1"
                        value={dailyRate}
                        onChange={(e) => setDailyRate(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-700">Internal Admin Notes / Remarks</label>
                <textarea
                  rows={3}
                  className="input-field"
                  placeholder="Add verification remarks, site visit date, or instructions..."
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                {onCreateQuotation && (
                  <button
                    type="button"
                    onClick={() => {
                      const rec = selectedRecord;
                      setSelectedRecord(null);
                      onCreateQuotation(rec);
                    }}
                    className="btn-navy text-xs"
                  >
                    Prepare Customer Quotation
                  </button>
                )}
                <div className="ml-auto flex gap-2">
                  <button type="button" onClick={() => setSelectedRecord(null)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-bold">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="btn-primary py-2.5 text-xs">
                    {saving ? 'Saving...' : 'Save Status Update'}
                  </button>
                </div>
              </div>
            </form>

            {history.length > 0 && (
              <div className="mt-6 border-t border-slate-200 pt-4">
                <h4 className="text-xs font-bold uppercase text-slate-500">Audit Status History</h4>
                <div className="mt-2 space-y-2">
                  {history.map((h) => (
                    <div key={h.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                      <span>
                        <strong>{h.old_status || 'New'}</strong> â†’ <strong className="text-[#F28C28]">{h.new_status}</strong>
                        {h.remarks ? ` (${h.remarks})` : ''}
                      </span>
                      <span className="text-slate-400">{new Date(h.changed_at).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

