import React, { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Info } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { ReportsSummary } from '../types';

export const ReportsPage: React.FC<{ scenarioKey: string }> = ({ scenarioKey }) => {
  const [summary, setSummary] = useState<ReportsSummary | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadReports = async () => {
    const res = await api.getReportsSummary(startDate || undefined, endDate || undefined);
    setSummary(res);
  };

  useEffect(() => {
    loadReports().catch(console.error);
  }, [scenarioKey, startDate, endDate]);

  const handleExportCsv = () => {
    window.open('/api/reports/export-csv', '_blank');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Reports & Analytics</h1>
          <p className="text-xs text-slate-400">
            Operational relief statistics computed from recorded scenario state, with CSV export.
          </p>
        </div>

        <button
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-xs font-semibold text-white"
        >
          <Download className="h-4 w-4" />
          Export CSV Report
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
        <span className="flex items-center gap-2">
          <Info className="h-4 w-4 text-amber-400 shrink-0" />
          {summary?.data_label || 'Sample Operational Metrics (Computed from recorded scenario state)'}
        </span>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0B1221] px-2.5 py-1 text-xs text-white"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0B1221] px-2.5 py-1 text-xs text-white"
          />
          {(startDate || endDate) && (
            <button
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="text-cyan-300 underline ml-1"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {summary && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-4">
              <div className="text-xs text-slate-400">Total Requests</div>
              <div className="mt-2 text-2xl font-bold text-white">
                {summary.metrics.total_requests}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-4">
              <div className="text-xs text-slate-400">Supplies Allocated</div>
              <div className="mt-2 text-2xl font-bold text-cyan-300">
                {summary.metrics.total_supplies_allocated}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-4">
              <div className="text-xs text-slate-400">Delivery Completion Rate</div>
              <div className="mt-2 text-2xl font-bold text-emerald-400">
                {summary.metrics.delivery_completion_rate_pct}%
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-4">
              <div className="text-xs text-slate-400">Avg Response Time</div>
              <div className="mt-2 text-2xl font-bold text-white">
                {summary.metrics.average_response_time_mins !== null
                  ? `${summary.metrics.average_response_time_mins} mins`
                  : 'N/A'}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-4">
              <div className="text-xs text-slate-400">AI Agent Actions</div>
              <div className="mt-2 text-2xl font-bold text-blue-400">
                {summary.metrics.total_agent_actions}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5">
              <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-cyan-400" />
                Warehouse Inventory Analysis (Units)
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.warehouse_analysis}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="warehouse" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                        borderRadius: '10px',
                      }}
                    />
                    <Bar dataKey="total_units" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5">
              <h3 className="text-sm font-semibold text-white mb-4">
                Agent Activity Statistics
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.agent_statistics} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis type="number" stroke="#94A3B8" fontSize={11} allowDecimals={false} />
                    <YAxis dataKey="agent" type="category" stroke="#94A3B8" fontSize={10} width={150} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                        borderRadius: '10px',
                      }}
                    />
                    <Bar dataKey="actions" fill="#06B6D4" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
