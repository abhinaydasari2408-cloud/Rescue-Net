import React, { useEffect, useState } from 'react';
import { Layers, Search, Info } from 'lucide-react';
import { api } from '../services/api';
import type { MapDataResponse } from '../types';
import { DisasterMapCanvas } from '../components/DisasterMapCanvas';

const LAYER_CONFIG = [
  { key: 'affected_area', label: 'Affected Areas', color: 'bg-orange-500' },
  { key: 'active_emergency', label: 'Active Emergencies', color: 'bg-red-500' },
  { key: 'shelter', label: 'Emergency Shelters', color: 'bg-emerald-500' },
  { key: 'hospital', label: 'Hospitals', color: 'bg-pink-500' },
  { key: 'warehouse', label: 'Warehouses', color: 'bg-blue-500' },
  { key: 'supply_center', label: 'Supply Centers', color: 'bg-cyan-500' },
  { key: 'vehicle', label: 'Vehicles (Simulated)', color: 'bg-yellow-400' },
  { key: 'blocked_road', label: 'Blocked Roads', color: 'bg-red-600' },
  { key: 'routes', label: 'Delivery Routes', color: 'bg-cyan-300' },
];

export const DisasterMapPage: React.FC<{ scenarioKey: string }> = ({ scenarioKey }) => {
  const [mapData, setMapData] = useState<MapDataResponse | null>(null);
  const [search, setSearch] = useState('');
  const [layers, setLayers] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(LAYER_CONFIG.map((l) => [l.key, true])),
  );

  useEffect(() => {
    api.getMapData().then(setMapData).catch(console.error);
  }, [scenarioKey]);

  const toggleLayer = (key: string) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Interactive Disaster Monitoring Map</h1>
          <p className="text-xs text-slate-400">
            Zoom, pan, toggle operational layers, search zones, and click markers for incident details.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search zone, hospital, vehicle..."
            className="w-full rounded-xl border border-slate-700 bg-[#0B1221] pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
        <Info className="h-4 w-4 shrink-0 text-amber-400" />
        <span>
          {mapData?.simulated_notice ||
            'All map coordinates, vehicle markers, and routes shown here are demonstration sample data, not live GPS telemetry.'}
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        {/* Map */}
        <div className="xl:col-span-3">
          {mapData ? (
            <DisasterMapCanvas
              data={mapData}
              visibleLayers={layers}
              searchQuery={search}
              heightClass="h-[560px]"
            />
          ) : (
            <div className="h-[560px] rounded-2xl border border-slate-800 bg-[#0B1221] flex items-center justify-center text-sm text-slate-400">
              Loading geographical disaster layers...
            </div>
          )}
        </div>

        {/* Layer Controls & Legend */}
        <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-4 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Layers className="h-4 w-4 text-cyan-400" />
            Map Layer Controls
          </div>
          <div className="space-y-2">
            {LAYER_CONFIG.map((layer) => (
              <label
                key={layer.key}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#111A2E]/70 px-3 py-2 cursor-pointer hover:border-slate-700"
              >
                <span className="flex items-center gap-2.5 text-xs font-medium text-slate-200">
                  <span className={`h-2.5 w-2.5 rounded-full ${layer.color}`} />
                  {layer.label}
                </span>
                <input
                  type="checkbox"
                  checked={layers[layer.key] !== false}
                  onChange={() => toggleLayer(layer.key)}
                  className="h-4 w-4 accent-cyan-500 rounded"
                />
              </label>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-800 text-xs text-slate-400 space-y-1.5">
            <div className="font-semibold text-slate-200">Severity Colors</div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Critical Emergency / Blocked Road
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-orange-500" /> High-Severity Affected Zone
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" /> Active Relief Corridor (Simulated)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
