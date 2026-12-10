import React from 'react';

const STYLE_MAP: Record<string, string> = {
  Critical: 'bg-red-500/15 text-red-300 border-red-500/40',
  High: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
  Medium: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  Low: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  Pending: 'bg-slate-500/20 text-slate-300 border-slate-500/40',
  Approved: 'bg-blue-500/15 text-blue-300 border-blue-500/40',
  Allocated: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  Dispatched: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
  'In Transit': 'bg-cyan-500/15 text-cyan-300 border-cyan-400/50',
  Delivered: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  Fulfilled: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  Delayed: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
  Cancelled: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  Rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  'In Stock': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  'Low Stock': 'bg-orange-500/15 text-orange-300 border-orange-500/40',
  'Out of Stock': 'bg-red-500/15 text-red-300 border-red-500/40',
};

export const StatusBadge: React.FC<{ value: string }> = ({ value }) => {
  const cls =
    STYLE_MAP[value] || 'bg-slate-700/40 text-slate-300 border-slate-600/50';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {value}
    </span>
  );
};
