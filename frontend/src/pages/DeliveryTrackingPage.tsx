import React, { useEffect, useState } from 'react';
import { Clock, Info, Truck } from 'lucide-react';
import { api } from '../services/api';
import type { DeliveryItem, MapDataResponse } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { DisasterMapCanvas } from '../components/DisasterMapCanvas';

const STATUS_OPTIONS: DeliveryItem['status'][] = [
  'Pending',
  'Approved',
  'Dispatched',
  'In Transit',
  'Delivered',
  'Delayed',
  'Cancelled',
];

export const DeliveryTrackingPage: React.FC<{
  scenarioKey: string;
  onDeliveryChanged: () => void;
}> = ({ scenarioKey, onDeliveryChanged }) => {
  const [deliveries, setDeliveries] = useState<DeliveryItem[]>([]);
  const [notice, setNotice] = useState('');
  const [mapData, setMapData] = useState<MapDataResponse | null>(null);
  const [selectedDelivery, setSelectedDelivery] = useState<DeliveryItem | null>(null);

  const loadDeliveries = async () => {
    const [delRes, mRes] = await Promise.all([api.getDeliveries(), api.getMapData()]);
    setDeliveries(delRes.items);
    setNotice(delRes.simulated_notice);
    setMapData(mRes);
    if (!selectedDelivery && delRes.items.length > 0) {
      setSelectedDelivery(delRes.items[0]);
    }
  };

  useEffect(() => {
    loadDeliveries().catch(console.error);
  }, [scenarioKey]);

  const handleStatusChange = async (deliveryId: string, newStatus: string) => {
    const res = await api.updateDeliveryStatus(deliveryId, newStatus);
    await loadDeliveries();
    setSelectedDelivery(res.item);
    onDeliveryChanged();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Delivery Tracking & Fleet Coordination</h1>
        <p className="text-xs text-slate-400">
          Monitor relief dispatches, update delivery states, and inspect simulated route telemetry.
        </p>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
        <Info className="h-4 w-4 text-amber-400 shrink-0" />
        <span>{notice || 'Vehicle positions and ETAs are simulated for demonstration.'}</span>
      </div>

      {/* Delivery Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {deliveries.slice(0, 4).map((d) => (
          <div
            key={d.delivery_id}
            onClick={() => setSelectedDelivery(d)}
            className={`cursor-pointer rounded-2xl border p-4 transition ${
              selectedDelivery?.delivery_id === d.delivery_id
                ? 'border-cyan-500/60 bg-[#111A2E]'
                : 'border-slate-800 bg-[#0B1221] hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-cyan-300">{d.delivery_id}</span>
              <StatusBadge value={d.status} />
            </div>
            <div className="mt-2 text-sm font-semibold text-white">
              {d.starting_point} &rarr; {d.destination}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              {d.vehicle_id} • {d.driver_name}
            </div>
            <div className="mt-2 text-[11px] text-slate-300 line-clamp-2">{d.assigned_supplies}</div>
            <div className="mt-2 text-[11px] text-cyan-400">{d.estimated_arrival}</div>
          </div>
        ))}
      </div>

      {/* Map + History */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8">
          {mapData && (
            <DisasterMapCanvas
              data={mapData}
              visibleLayers={{
                vehicle: true,
                routes: true,
                warehouse: true,
                supply_center: true,
                affected_area: true,
                hospital: true,
                shelter: true,
                blocked_road: true,
                active_emergency: false,
              }}
              heightClass="h-[360px]"
            />
          )}
        </div>

        <div className="xl:col-span-4 rounded-2xl border border-slate-800 bg-[#0B1221] p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Clock className="h-4 w-4 text-cyan-400" />
            Delivery History {selectedDelivery ? `(${selectedDelivery.delivery_id})` : ''}
          </div>
          {selectedDelivery ? (
            <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
              {selectedDelivery.history.map((h, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-800 bg-[#111A2E]/70 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <StatusBadge value={h.status} />
                    <span className="text-[10px] text-slate-500">
                      {new Date(h.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-300">{h.note}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">Select a delivery card to inspect history.</p>
          )}
        </div>
      </div>

      {/* Tracking Table */}
      <div className="rounded-2xl border border-slate-800 bg-[#0B1221] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#111A2E] border-b border-slate-800 text-slate-400">
              <tr>
                <th className="py-3 px-4">Delivery ID</th>
                <th className="py-3 px-4">Vehicle / Driver (Sample)</th>
                <th className="py-3 px-4">Route</th>
                <th className="py-3 px-4">Assigned Supplies</th>
                <th className="py-3 px-4">ETA / Completion</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {deliveries.map((d) => (
                <tr key={d.delivery_id} className="hover:bg-slate-800/30">
                  <td className="py-3 px-4 font-mono text-cyan-300">{d.delivery_id}</td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-white flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5 text-blue-400" />
                      {d.vehicle_id}
                    </div>
                    <div className="text-[11px] text-slate-400">{d.driver_name}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-200">
                    {d.starting_point} &rarr; {d.destination}
                  </td>
                  <td className="py-3 px-4 text-slate-300 max-w-xs truncate">
                    {d.assigned_supplies}
                  </td>
                  <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                    {d.completion_time
                      ? `Done ${new Date(d.completion_time).toLocaleTimeString()}`
                      : d.estimated_arrival}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge value={d.status} />
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={d.status}
                      onChange={(e) => handleStatusChange(d.delivery_id, e.target.value)}
                      className="rounded-lg border border-slate-700 bg-[#111A2E] px-2.5 py-1 text-xs text-white"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
