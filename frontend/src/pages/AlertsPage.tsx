import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import type { AlertItem } from '../types';
import { StatusBadge } from '../components/StatusBadge';

const ALERT_CATEGORIES = [
  'All',
  'Severe weather',
  'Flood warning',
  'Infrastructure damage',
  'Critical supply shortage',
  'Blocked route',
  'Emergency request',
  'Delivery delay',
];

export const AlertsPage: React.FC<{ onAlertsChanged: () => void }> = ({ onAlertsChanged }) => {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [category, setCategory] = useState('All');
  const [severity, setSeverity] = useState('All');
  const [onlyUnread, setOnlyUnread] = useState(false);

  const loadAlerts = async () => {
    const res = await api.getAlerts(category, severity, onlyUnread);
    setAlerts(res.items);
  };

  useEffect(() => {
    loadAlerts().catch(console.error);
  }, [category, severity, onlyUnread]);

  const handleMarkRead = async (id: string) => {
    await api.markAlertRead(id);
    await loadAlerts();
    onAlertsChanged();
  };

  const handleResolve = async (id: string) => {
    await api.resolveAlert(id);
    await loadAlerts();
    onAlertsChanged();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Alerts & Notifications Center</h1>
        <p className="text-xs text-slate-400">
          Automated alerts generated from severe weather, blocked corridors, low inventory, and priority incidents.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-700 bg-[#0B1221] px-3 py-2 text-xs text-white"
        >
          {ALERT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Categories' : c}
            </option>
          ))}
        </select>

        <select
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          className="rounded-xl border border-slate-700 bg-[#0B1221] px-3 py-2 text-xs text-white"
        >
          <option value="All">All Severities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

        <label className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0B1221] px-3 py-2 text-xs text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyUnread}
            onChange={(e) => setOnlyUnread(e.target.checked)}
            className="accent-cyan-500"
          />
          Unread only
        </label>
      </div>

      <div className="space-y-3">
        {alerts.map((al) => (
          <div
            key={al.alert_id}
            className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              al.resolved
                ? 'border-slate-800/70 bg-[#0B1221]/60 opacity-65'
                : !al.read
                ? 'border-orange-500/40 bg-[#111A2E]'
                : 'border-slate-800 bg-[#0B1221]'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Bell className="h-4 w-4 text-orange-400" />
                <span className="text-sm font-semibold text-white">{al.category}</span>
                <StatusBadge value={al.severity} />
                {!al.read && (
                  <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                    UNREAD
                  </span>
                )}
                {al.resolved && (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    RESOLVED
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300">{al.description}</p>
              <div className="text-[11px] text-slate-500">
                Location: {al.location} • {new Date(al.timestamp).toLocaleString()}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!al.read && (
                <button
                  onClick={() => handleMarkRead(al.alert_id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:text-white"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark Read
                </button>
              )}
              {!al.resolved && (
                <button
                  onClick={() => handleResolve(al.alert_id)}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-600/30"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark Resolved
                </button>
              )}
            </div>
          </div>
        ))}
        {alerts.length === 0 && (
          <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-10 text-center text-xs text-slate-400">
            No alerts match the current filters.
          </div>
        )}
      </div>
    </div>
  );
};
