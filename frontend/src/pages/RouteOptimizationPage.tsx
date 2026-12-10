import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Compass, Navigation, ShieldAlert, Truck } from 'lucide-react';
import { api } from '../services/api';
import type { MapDataResponse, RouteOptimizeResponse, VehicleItem } from '../types';
import { DisasterMapCanvas } from '../components/DisasterMapCanvas';
import { StatusBadge } from '../components/StatusBadge';

export const RouteOptimizationPage: React.FC<{
  scenarioKey: string;
  onDeliveryCreated: () => void;
}> = ({ scenarioKey, onDeliveryCreated }) => {
  const [warehouses, setWarehouses] = useState<string[]>([]);
  const [destinations, setDestinations] = useState<string[]>([]);
  const [roads, setRoads] = useState<string[]>([]);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [mapData, setMapData] = useState<MapDataResponse | null>(null);

  const [startWh, setStartWh] = useState('Central Depot');
  const [dest, setDest] = useState('Rivergate North');
  const [vehicleId, setVehicleId] = useState('');
  const [blockedRoads, setBlockedRoads] = useState<string[]>([]);
  const [result, setResult] = useState<RouteOptimizeResponse | null>(null);
  const [dispatchMsg, setDispatchMsg] = useState('');

  useEffect(() => {
    Promise.all([api.getRoutingOptions(), api.getMapData()])
      .then(([opts, m]) => {
        setWarehouses(opts.warehouses);
        setDestinations(opts.destinations);
        setRoads(opts.roads);
        setBlockedRoads(opts.active_blocked_roads);
        setVehicles(opts.vehicles);
        if (opts.warehouses.length) setStartWh(opts.warehouses[0]);
        if (opts.vehicles.length) setVehicleId(opts.vehicles[0].vehicle_id);
        setMapData(m);
      })
      .catch(console.error);
  }, [scenarioKey]);

  const toggleBlockedRoad = (road: string) => {
    setBlockedRoads((prev) =>
      prev.includes(road) ? prev.filter((r) => r !== road) : [...prev, road],
    );
  };

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setDispatchMsg('');
    const res = await api.optimizeRoute({
      starting_warehouse: startWh,
      destination: dest,
      vehicle_id: vehicleId || undefined,
      blocked_roads: blockedRoads,
      hazard_locations: [],
    });
    setResult(res);
  };

  const handleStageDelivery = async () => {
    if (!result?.found || !result.recommended_route) return;
    const veh = vehicles.find((v) => v.vehicle_id === vehicleId) || vehicles[0];
    const res = await api.createDelivery({
      vehicle_id: veh?.vehicle_id || 'TRK-03',
      driver_name: veh?.driver_name || 'Elena Rostova (Sample)',
      starting_point: result.starting_warehouse,
      destination: result.destination,
      assigned_supplies: 'Route-Optimized Relief Cargo (Sample)',
      route_id: result.route_id,
      estimated_arrival: `${result.estimated_duration_mins} mins (Simulated)`,
    });
    setDispatchMsg(res.message);
    onDeliveryCreated();
  };

  const highlightedCoords =
    result?.recommended_route?.coordinates.map((c) => [c.lat, c.lng] as [number, number]) ||
    undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Safe Route Optimization</h1>
        <p className="text-xs text-slate-400">
          Graph-based Dijkstra pathfinding avoiding blocked roads and hazard segments.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={handleCalculate}
          className="xl:col-span-5 rounded-2xl border border-slate-800 bg-[#0B1221] p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Starting Warehouse</label>
              <select
                value={startWh}
                onChange={(e) => setStartWh(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
              >
                {warehouses.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Destination</label>
              <select
                value={dest}
                onChange={(e) => setDest(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
              >
                {destinations.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Assigned Vehicle (Sample)</label>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
            >
              {vehicles.map((v) => (
                <option key={v.vehicle_id} value={v.vehicle_id}>
                  {v.vehicle_id} — {v.type} ({v.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Blocked Roads to Avoid ({blockedRoads.length} selected)
            </label>
            <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
              {roads.map((road) => {
                const checked = blockedRoads.includes(road);
                return (
                  <label
                    key={road}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer ${
                      checked
                        ? 'border-red-500/40 bg-red-500/10 text-red-200'
                        : 'border-slate-800 bg-[#111A2E]/60 text-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleBlockedRoad(road)}
                      className="accent-red-500"
                    />
                    <span className="truncate">{road}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 px-4 py-2.5 text-sm font-semibold text-white"
          >
            <Compass className="h-4 w-4" />
            Calculate Safer Route
          </button>
        </form>

        {/* Results + Map */}
        <div className="xl:col-span-7 space-y-4">
          {result && (
            <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Navigation className="h-4 w-4 text-cyan-400" />
                  <h3 className="text-sm font-bold text-white">
                    {result.starting_warehouse} &rarr; {result.destination}
                  </h3>
                </div>
                <StatusBadge value={result.risk_level} />
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                <span>{result.safety_notice}</span>
              </div>

              {result.found && result.recommended_route ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-3">
                      <div className="text-[11px] text-slate-400">Est. Distance</div>
                      <div className="text-base font-bold text-white">
                        {result.estimated_distance_km} km
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-3">
                      <div className="text-[11px] text-slate-400">Est. Duration</div>
                      <div className="text-base font-bold text-cyan-300">
                        ~{result.estimated_duration_mins} mins
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-3">
                      <div className="text-[11px] text-slate-400">Mode</div>
                      <div className="text-xs font-mono text-slate-200 mt-1">
                        {result.routing_mode}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-xs">
                    <div className="font-semibold text-cyan-300">Recommended Route Corridor:</div>
                    <div className="mt-1 text-white">
                      {result.recommended_route.nodes.join(' → ')}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      Roads: {result.recommended_route.roads.join(' • ')}
                    </div>
                  </div>

                  {result.alternative_route && (
                    <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-3 text-xs">
                      <div className="font-semibold text-slate-300">
                        Alternative Route ({result.alternative_route.distance_km} km, ~
                        {result.alternative_route.estimated_duration_mins} mins):
                      </div>
                      <div className="mt-1 text-slate-400">
                        {result.alternative_route.nodes.join(' → ')}
                      </div>
                    </div>
                  )}

                  {dispatchMsg && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      {dispatchMsg}
                    </div>
                  )}

                  <button
                    onClick={handleStageDelivery}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white"
                  >
                    <Truck className="h-4 w-4" />
                    Approve & Assign Simulated Delivery
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  No open path found with the selected blocked roads.
                </div>
              )}
            </div>
          )}

          {mapData && (
            <DisasterMapCanvas
              data={mapData}
              visibleLayers={{
                affected_area: true,
                warehouse: true,
                supply_center: true,
                hospital: true,
                shelter: true,
                blocked_road: true,
                vehicle: false,
                active_emergency: false,
                routes: false,
              }}
              highlightedRouteCoords={highlightedCoords}
              heightClass="h-[360px]"
            />
          )}
        </div>
      </div>
    </div>
  );
};
