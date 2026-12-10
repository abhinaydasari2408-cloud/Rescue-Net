import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { MapDataResponse, MapMarker } from '../types';

interface DisasterMapCanvasProps {
  data: MapDataResponse;
  visibleLayers: Record<string, boolean>;
  searchQuery?: string;
  heightClass?: string;
  highlightedRouteCoords?: [number, number][];
}

const CATEGORY_COLORS: Record<MapMarker['category'], string> = {
  affected_area: '#F97316',
  active_emergency: '#EF4444',
  shelter: '#10B981',
  hospital: '#EC4899',
  warehouse: '#3B82F6',
  supply_center: '#06B6D4',
  vehicle: '#FACC15',
  blocked_road: '#DC2626',
};

const CATEGORY_LABELS: Record<MapMarker['category'], string> = {
  affected_area: 'Affected Area',
  active_emergency: 'Active Emergency',
  shelter: 'Emergency Shelter',
  hospital: 'Hospital',
  warehouse: 'Warehouse',
  supply_center: 'Relief Supply Center',
  vehicle: 'Delivery Vehicle (Simulated)',
  blocked_road: 'Blocked Road',
};

export const DisasterMapCanvas: React.FC<DisasterMapCanvasProps> = ({
  data,
  visibleLayers,
  searchQuery = '',
  heightClass = 'h-[520px]',
  highlightedRouteCoords,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: data.center,
      zoom: 12,
      zoomControl: true,
    });

    // Dark Carto basemap with graceful grid background behind it
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Base road network segments
    for (const seg of data.road_segments) {
      L.polyline([seg.from_coord, seg.to_coord], {
        color: seg.blocked ? '#EF4444' : '#334155',
        weight: seg.blocked ? 4 : 2,
        dashArray: seg.blocked ? '6 6' : undefined,
        opacity: seg.blocked ? 0.9 : 0.65,
      })
        .bindPopup(
          `<div style="font-size:12px;">
            <strong>${seg.road_name}</strong><br/>
            Status: <span style="color:${seg.blocked ? '#f87171' : '#34d399'}">${
            seg.blocked ? 'BLOCKED' : 'Open Corridor'
          }</span>
          </div>`,
        )
        .addTo(group);
    }

    // Active delivery routes
    if (visibleLayers.routes !== false) {
      for (const rt of data.routes) {
        L.polyline(rt.coordinates, {
          color: '#22D3EE',
          weight: 3.5,
          opacity: 0.85,
        })
          .bindPopup(
            `<div style="font-size:12px;">
              <strong>Delivery ${rt.delivery_id}</strong><br/>
              Vehicle: ${rt.vehicle_id} (${rt.status})<br/>
              <em>Simulated relief corridor</em>
            </div>`,
          )
          .addTo(group);
      }
    }

    // Highlighted route from Route Optimizer
    if (highlightedRouteCoords && highlightedRouteCoords.length >= 2) {
      L.polyline(highlightedRouteCoords, {
        color: '#F97316',
        weight: 5,
        opacity: 0.95,
      }).addTo(group);
    }

    const q = searchQuery.trim().toLowerCase();
    let matchedCenter: [number, number] | null = null;

    for (const m of data.markers) {
      if (visibleLayers[m.category] === false) continue;

      const isMatch =
        q.length > 0 &&
        (m.name.toLowerCase().includes(q) ||
          CATEGORY_LABELS[m.category].toLowerCase().includes(q));

      if (isMatch && !matchedCenter) {
        matchedCenter = [m.lat, m.lng];
      }

      const color =
        m.category === 'affected_area' || m.category === 'active_emergency'
          ? m.severity === 'Critical'
            ? '#EF4444'
            : '#F97316'
          : CATEGORY_COLORS[m.category];

      const radius = m.category === 'active_emergency' ? 11 : isMatch ? 12 : 8;

      const marker = L.circleMarker([m.lat, m.lng], {
        radius,
        color: isMatch ? '#FFFFFF' : color,
        weight: isMatch ? 3 : 2,
        fillColor: color,
        fillOpacity: 0.85,
      });

      const detailsHtml = Object.entries(m.details || {})
        .slice(0, 5)
        .map(([k, v]) => `<div><span style="color:#94a3b8">${k}:</span> ${String(v)}</div>`)
        .join('');

      marker.bindPopup(
        `<div style="min-width:190px;font-size:12px;line-height:1.45">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;color:${color};font-weight:700;">
            ${CATEGORY_LABELS[m.category]}
          </div>
          <div style="font-size:13px;font-weight:700;margin:2px 0 6px;">${m.name}</div>
          ${detailsHtml}
        </div>`,
      );

      marker.addTo(group);
      if (isMatch) {
        marker.openPopup();
      }
    }

    if (matchedCenter) {
      map.setView(matchedCenter, 13, { animate: true });
    }
  }, [data, visibleLayers, searchQuery, highlightedRouteCoords]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-2xl border border-slate-700/70 overflow-hidden bg-[#080F20]`}
    />
  );
};
