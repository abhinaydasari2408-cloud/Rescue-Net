import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Bot,
  Box,
  ChevronDown,
  ClipboardList,
  Compass,
  Image as ImageIcon,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Play,
  Search,
  Settings,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import type { NavPageId, ScenarioMeta } from '../types';
import { RescueNetLogo } from '../components/Logo';

interface DashboardLayoutProps {
  activePage: NavPageId;
  onNavigate: (page: NavPageId) => void;
  scenario: ScenarioMeta | null;
  unreadAlerts: number;
  backendHealthy: boolean;
  globalSearch: string;
  onGlobalSearchChange: (q: string) => void;
  onLoadDemo: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: NavPageId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'map', label: 'Disaster Map', icon: MapIcon },
  { id: 'image-intelligence', label: 'Image Intelligence', icon: ImageIcon },
  { id: 'agents', label: 'AI Agent Center', icon: Bot },
  { id: 'supply', label: 'Supply Management', icon: Box },
  { id: 'requests', label: 'Emergency Requests', icon: ClipboardList },
  { id: 'routes', label: 'Route Optimization', icon: Compass },
  { id: 'deliveries', label: 'Delivery Tracking', icon: Truck },
  { id: 'alerts', label: 'Alerts & Notifications', icon: Bell },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  activePage,
  onNavigate,
  scenario,
  unreadAlerts,
  backendHealthy,
  globalSearch,
  onGlobalSearchChange,
  onLoadDemo,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#060B18] text-slate-100 flex">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0B1221] border-r border-slate-800/80 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800/80">
          <RescueNetLogo />
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onNavigate(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-gradient-to-r from-cyan-500/20 to-blue-600/15 text-cyan-300 border border-cyan-500/35 shadow-sm shadow-cyan-500/10'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                  {item.label}
                </span>
                {item.id === 'alerts' && unreadAlerts > 0 && (
                  <span className="rounded-full bg-orange-500/20 border border-orange-500/40 px-2 py-0.5 text-[11px] font-bold text-orange-300">
                    {unreadAlerts}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/80">
          <button
            onClick={onLoadDemo}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 px-3 py-2.5 text-xs font-semibold text-white shadow-lg shadow-cyan-900/30 transition"
          >
            <Play className="h-3.5 w-3.5" />
            Load Demo Scenario
          </button>
          <p className="mt-2 text-center text-[10px] text-slate-500">
            Human approval required for dispatch
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation */}
        <header className="sticky top-0 z-30 bg-[#0B1221]/90 backdrop-blur-md border-b border-slate-800/80 px-4 lg:px-6 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-[200px]">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg border border-slate-700 bg-slate-800/60 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => onGlobalSearchChange(e.target.value)}
                  placeholder="Search locations, supplies, requests..."
                  className="w-full rounded-xl border border-slate-700/80 bg-[#111A2E] pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Scenario Indicator */}
              <div className="hidden md:flex items-center gap-2 rounded-xl border border-orange-500/35 bg-orange-500/10 px-3 py-1.5 text-xs font-semibold text-orange-300">
                <AlertTriangle className="h-3.5 w-3.5 text-orange-400" />
                <span>Scenario: {scenario?.label || 'Severe Flooding'}</span>
              </div>

              {/* System Status */}
              <div
                className={`hidden sm:flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                  backendHealthy
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                    : 'border-red-500/35 bg-red-500/10 text-red-300'
                }`}
              >
                <Activity className="h-3.5 w-3.5" />
                <span>{backendHealthy ? 'API Online' : 'API Offline'}</span>
              </div>

              {/* Notification Icon */}
              <button
                onClick={() => onNavigate('alerts')}
                className="relative rounded-xl border border-slate-700/80 bg-[#111A2E] p-2 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300 transition"
                title="View Alerts & Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white">
                    {unreadAlerts}
                  </span>
                )}
              </button>

              {/* Profile Menu */}
              <div className="relative">
                <button
                  onClick={() => setProfileOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#111A2E] px-2.5 py-1.5 text-left hover:border-slate-600"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 text-xs font-bold text-white">
                    AV
                  </div>
                  <div className="hidden xl:block">
                    <div className="text-xs font-semibold text-white leading-tight">Aria Vance</div>
                    <div className="text-[10px] text-slate-400 leading-tight">Ops Lead</div>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-700 bg-[#0F172A] p-2 shadow-2xl z-50">
                    <div className="px-3 py-2 border-b border-slate-800">
                      <p className="text-xs font-semibold text-white">Commander Aria Vance</p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <ShieldCheck className="h-3 w-3 text-cyan-400" />
                        Demo Auth Session
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        onNavigate('settings');
                      }}
                      className="mt-1 w-full rounded-lg px-3 py-2 text-left text-xs text-slate-300 hover:bg-slate-800"
                    >
                      Integration Settings
                    </button>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        onLoadDemo();
                      }}
                      className="w-full rounded-lg px-3 py-2 text-left text-xs text-cyan-300 hover:bg-slate-800"
                    >
                      Reset to Demo Scenario
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
