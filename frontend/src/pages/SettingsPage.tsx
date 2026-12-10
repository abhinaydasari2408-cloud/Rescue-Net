import React, { useEffect, useState } from 'react';
import { CheckCircle2, Database, KeyRound, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import type { SystemSettingsStatus } from '../types';

export const SettingsPage: React.FC = () => {
  const [status, setStatus] = useState<SystemSettingsStatus | null>(null);

  useEffect(() => {
    api.getSettingsStatus().then(setStatus).catch(console.error);
  }, []);

  if (!status) {
    return <div className="text-sm text-slate-400">Loading integration settings...</div>;
  }

  const rows = [
    {
      name: 'Google Gemini Vision AI',
      configured: status.integrations.gemini_vision.configured,
      mode: status.integrations.gemini_vision.mode,
      envVar: 'GEMINI_API_KEY',
    },
    {
      name: 'Google Agent Development Kit (ADK)',
      configured: status.integrations.google_adk.configured,
      mode: status.integrations.google_adk.mode,
      envVar: 'ENABLE_GOOGLE_ADK + GEMINI_API_KEY',
    },
    {
      name: 'Database Persistence',
      configured: status.integrations.database.configured,
      mode: status.integrations.database.mode,
      envVar: 'FIREBASE_PROJECT_ID + FIREBASE_CREDENTIALS_PATH',
    },
    {
      name: 'Weather Monitoring API',
      configured: status.integrations.weather_api.configured,
      mode: status.integrations.weather_api.mode,
      envVar: 'WEATHER_API_KEY',
    },
    {
      name: 'Maps & Routing Engine',
      configured: status.integrations.maps_routing.configured,
      mode: status.integrations.maps_routing.mode,
      envVar: 'GOOGLE_MAPS_API_KEY',
    },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-white">System Settings & API Integrations</h1>
        <p className="text-xs text-slate-400">
          API keys are stored securely on the backend in <code>backend/.env</code> and never exposed to the browser.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#0B1221] divide-y divide-slate-800">
        {rows.map((row) => (
          <div
            key={row.name}
            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <div className="text-sm font-semibold text-white flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-cyan-400" />
                {row.name}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Active Mode: <span className="text-slate-200 font-medium">{row.mode}</span>
              </div>
              <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                Configure via: {row.envVar}
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                row.configured
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {row.configured ? 'Live Configured' : 'Demo / Local Fallback'}
            </span>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-cyan-200">
          <ShieldCheck className="h-5 w-5 text-cyan-400" />
          Safety & Human-in-the-Loop Policy
        </div>
        <ul className="text-xs text-slate-300 space-y-1">
          <li>• Human approval required before dispatch: <strong>Enabled</strong></li>
          <li>• Automatic external supply orders or vehicle dispatch: <strong>Disabled</strong></li>
          <li>• Storage backend: <Database className="inline h-3.5 w-3.5 mx-1" /> {status.integrations.database.mode}</li>
        </ul>
      </div>
    </div>
  );
};
