import React from 'react';

const STATUS_STYLES: Record<string, string> = {
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  'Under Review': 'bg-blue-100 text-blue-800 border-blue-200',
  Accepted: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Rejected: 'bg-rose-100 text-rose-800 border-rose-200',
  'In Progress': 'bg-indigo-100 text-indigo-800 border-indigo-200',
  Completed: 'bg-teal-100 text-teal-800 border-teal-200',
  Sent: 'bg-sky-100 text-sky-800 border-sky-200',
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  Available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Partially Booked': 'bg-amber-100 text-amber-800 border-amber-200',
  Unavailable: 'bg-rose-100 text-rose-800 border-rose-200'
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const cls = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {status}
    </span>
  );
};
