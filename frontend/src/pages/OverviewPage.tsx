import React, { useState } from 'react';
import {
  Activity,
  AlertOctagon,
  Bot,
  Box,
  CheckCircle2,
  Clock,
  MapPin,
  Play,
  ShieldAlert,
  Sparkles,
  Truck,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DashboardOverview, NavPageId, ScenarioId } from '../types';
import { StatusBadge } from '../components/StatusBadge';

interface OverviewPageProps {
  data: DashboardOverview | null;
  loading: boolean;
  activeScenario: ScenarioId;
  onSwitchScenario: (scenario: ScenarioId) => void;
  onLoadDemo: () => void;
  onRunWorkflowDirect: () => void;
  onNavigate: (page: NavPageId) => void;
}

const SCENARIO_OPTIONS: Array<{ id: ScenarioId; label: string }> = [
  { id: 'severe_flooding', label: 'Severe Flooding' },
  { id: 'earthquake', label: 'Earthquake' },
  { id: 'cyclone', label: 'Cyclone' },
  { id: 'supply_chain_disruption', label: 'Supply Chain Disruption' },
];

const SEVERITY_COLORS: Record<string, string> = {
  Critical: '#EF4444',
  High: '#F97316',
  Medium: '#F59E0B',
  Low: '#10B981',
};

const DELIVERY_COLORS = ['#22D3EE', '#3B82F6', '#10B981', '#F97316', '#94A3B8', '#EF4444'];

export const OverviewPage: React.FC<OverviewPageProps> = ({
  data,
  loading,
  activeScenario,
  onSwitchScenario,
  onLoadDemo,
  onRunWorkflowDirect,
  onNavigate,
}) => {
  const [switching, setSwitching] = useState(false);

  const handleScenarioChange = async (id: ScenarioId) => {
    setSwitching(true);
    try {
      await onSwitchScenario(id);
    } finally {
      setSwitching(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-pulse">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-slate-800/50 border border-slate-800" />
        ))}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-red-200">
        Unable to load dashboard data. Ensure the FastAPI backend service is running and reachable at /api.
      </div>
    );
  }

  const kpis = [
    {
      label: 'Active Emergencies',
      value: data.kpis.total_active_emergencies,
      icon: AlertOctagon,
      accent: 'text-red-400 bg-red-500/15 border-red-500/30',
    },
    {
      label: 'Affected Locations',
      value: data.kpis.affected_locations,
      icon: MapPin,
      accent: 'text-orange-400 bg-orange-500/15 border-orange-500/30',
    },
    {
      label: 'Critical Requests',
      value: data.kpis.critical_emergency_requests,
      icon: ShieldAlert,
      accent: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
    },
    {
      label: 'Available Supplies',
      value: data.kpis.available_relief_supplies.toLocaleString(),
      icon: Box,
      accent: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/30',
    },
    {
      label: 'Active Vehicles (Sim)',
      value: data.kpis.active_delivery_vehicles,
      icon: Truck,
      accent: 'text-blue-400 bg-blue-500/15 border-blue-500/30',
    },
    {
      label: 'Completed Deliveries',
      value: data.kpis.completed_deliveries,
      icon: CheckCircle2,
      accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
    },
    {
      label: 'Pending Deliveries',
      value: data.kpis.pending_deliveries,
      icon: Clock,
      accent: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/30',
    },
    {
      label: 'AI Agents Online',
      value: data.kpis.ai_agents_online,
      icon: Bot,
      accent: 'text-cyan-300 bg-cyan-500/15 border-cyan-400/40',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner & Controls */}
      <div className="glass-panel rounded-2xl p-5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-cyan-500/15 border border-cyan-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
              {data.scenario.region}
            </span>
            <span className="rounded-full bg-slate-800 border border-slate-700 px-2.5 py-0.5 text-[11px] text-slate-300">
              Weather Risk: <strong className="text-orange-300">{data.scenario.weather_risk}</strong>
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
            Emergency Command Overview — {data.scenario.label}
          </h1>
          <p className="mt-1 text-sm text-slate-400">{data.scenario.summary}</p>
          <p className="mt-1 text-xs text-slate-500">{data.data_notice}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0B1221] px-3 py-2">
            <span className="text-xs font-medium text-slate-400">Scenario:</span>
            <select
              value={activeScenario}
              disabled={switching}
              onChange={(e) => handleScenarioChange(e.target.value as ScenarioId)}
              className="bg-transparent text-sm font-semibold text-cyan-300 focus:outline-none cursor-pointer"
            >
              {SCENARIO_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-[#0F172A] text-white">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={onLoadDemo}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition"
          >
            <Play className="h-4 w-4 text-cyan-400" />
            Load Demo Scenario
          </button>

          <button
            onClick={onRunWorkflowDirect}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-orange-500/20 transition"
          >
            <Zap className="h-4 w-4" />
            Run AI Emergency Response
          </button>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-800/90 bg-[#0B1221] p-4 hover:border-cyan-500/30 transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{kpi.label}</span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl border ${kpi.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold tracking-tight text-white">{kpi.value}</div>
            </div>
          );
        })}
      </div>

      {/* 3 Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Chart 1: Emergency Severity Distribution */}
        <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5">
          <h3 className="text-sm font-semibold text-white">Emergency Severity Distribution</h3>
          <p className="text-xs text-slate-400 mb-4">Active requests by urgency tier</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.severity_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '10px',
                    color: '#F8FAFC',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {data.charts.severity_distribution.map((entry) => (
                    <Cell key={entry.name} fill={SEVERITY_COLORS[entry.name] || '#3B82F6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Supply Availability */}
        <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5">
          <h3 className="text-sm font-semibold text-white">Supply Availability vs Minimum</h3>
          <p className="text-xs text-slate-400 mb-4">Current inventory across demo warehouses</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.supply_availability}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="category" stroke="#94A3B8" fontSize={10} interval={0} angle={-18} textAnchor="end" height={50} />
                <YAxis stroke="#94A3B8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '10px',
                    color: '#F8FAFC',
                  }}
                />
                <Bar dataKey="available" name="Available" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="minimum" name="Min Threshold" fill="#F97316" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Delivery Status */}
        <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5">
          <h3 className="text-sm font-semibold text-white">Delivery Status Breakdown</h3>
          <p className="text-xs text-slate-400 mb-4">Simulated relief convoy assignments</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.charts.delivery_status}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={78}
                  paddingAngle={4}
                >
                  {data.charts.delivery_status.map((entry, idx) => (
                    <Cell key={entry.status} fill={DELIVERY_COLORS[idx % DELIVERY_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '10px',
                    color: '#F8FAFC',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom 2x2 Operational Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Priority Emergency Requests */}
        <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Priority Emergency Requests</h3>
            <button
              onClick={() => onNavigate('requests')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              Manage All &rarr;
            </button>
          </div>
          <div className="space-y-2.5">
            {data.priority_requests.map((req) => (
              <div
                key={req.request_id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#111A2E]/70 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-cyan-300">{req.request_id}</span>
                    <span className="text-sm font-semibold text-white truncate">
                      {req.affected_location}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate">
                    {req.required_supplies} ({req.quantity} units)
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono text-slate-300">P:{req.priority_score}</span>
                  <StatusBadge value={req.severity} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent AI Agent Activities */}
        <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              Recent AI Agent Activities
            </h3>
            <button
              onClick={() => onNavigate('agents')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              Agent Center &rarr;
            </button>
          </div>
          <div className="space-y-2.5">
            {data.recent_agent_activities.map((act) => (
              <div
                key={act.activity_id}
                className="rounded-xl border border-slate-800 bg-[#111A2E]/70 px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-cyan-300">{act.agent_name}</span>
                  <span className="text-[11px] text-slate-500">
                    {new Date(act.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-300">{act.summary}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Emergency Alerts */}
        <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Recent Emergency Alerts</h3>
            <button
              onClick={() => onNavigate('alerts')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              Alerts Center &rarr;
            </button>
          </div>
          <div className="space-y-2.5">
            {data.recent_alerts.map((al) => (
              <div
                key={al.alert_id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-[#111A2E]/70 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">{al.category}</span>
                    <span className="text-[11px] text-slate-400">• {al.location}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400 line-clamp-2">{al.description}</p>
                </div>
                <StatusBadge value={al.severity} />
              </div>
            ))}
          </div>
        </div>

        {/* Active Delivery Overview */}
        <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-400" />
              Active Delivery Overview (Simulated)
            </h3>
            <button
              onClick={() => onNavigate('deliveries')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              Track Fleet &rarr;
            </button>
          </div>
          <div className="space-y-2.5">
            {data.active_deliveries.map((del) => (
              <div
                key={del.delivery_id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#111A2E]/70 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-blue-300">{del.delivery_id}</span>
                    <span className="text-xs font-semibold text-white truncate">
                      {del.starting_point} &rarr; {del.destination}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate">
                    {del.vehicle_id} • {del.estimated_arrival}
                  </p>
                </div>
                <StatusBadge value={del.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
