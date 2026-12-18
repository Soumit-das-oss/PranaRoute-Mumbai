import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { AlertTriangle, Navigation, Waves } from 'lucide-react';
import { MONSOON_FLOOD_ZONES } from '../data/mumbaiLocations';
import type { HospitalMatch, Incident, RouteResult } from '../types';

interface MumbaiMapProps {
  incident: Incident;
  ambulancePos: [number, number];
  topMatches: HospitalMatch[];
  selectedHospitalId: string | null;
  routesByHospitalId: Record<string, RouteResult>;
  monsoonMode: boolean;
  onMapClick: (lat: number, lng: number) => void;
  onSelectHospital: (hospitalId: string) => void;
}

export const MumbaiMap: React.FC<MumbaiMapProps> = ({
  incident,
  ambulancePos,
  topMatches,
  selectedHospitalId,
  routesByHospitalId,
  monsoonMode,
  onMapClick,
  onSelectHospital,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const floodLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const onMapClickRef = useRef(onMapClick);

  useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [19.076, 72.885],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    floodLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    markerLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      onMapClickRef.current(
        Number(e.latlng.lat.toFixed(5)),
        Number(e.latlng.lng.toFixed(5))
      );
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Render Flood Zones
  useEffect(() => {
    const layer = floodLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (!monsoonMode) return;

    for (const zone of MONSOON_FLOOD_ZONES) {
      const circle = L.circle([zone.lat, zone.lng], {
        radius: zone.radiusMeters,
        color: '#FF4D4F',
        weight: 1.5,
        fillColor: '#FF4D4F',
        fillOpacity: 0.22,
        dashArray: '4, 4',
      });
      circle.bindPopup(
        `<div class="text-xs"><strong class="text-rose-400">${zone.name}</strong><br/>Severity: ${zone.severity} waterlogging<br/><span class="text-slate-400">Routes automatically rerouted</span></div>`
      );
      circle.addTo(layer);
    }
  }, [monsoonMode]);

  // Render Routes
  useEffect(() => {
    const layer = routeLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const activeId = selectedHospitalId ?? topMatches[0]?.hospital.id;

    // Draw alternates first, primary last so cyan is on top
    const ordered = [...topMatches].sort((a, b) => {
      if (a.hospital.id === activeId) return 1;
      if (b.hospital.id === activeId) return -1;
      return 0;
    });

    for (const match of ordered) {
      const route = routesByHospitalId[match.hospital.id];
      const coords: [number, number][] = route?.coordinates ?? [
        [incident.lat, incident.lng],
        [match.hospital.lat, match.hospital.lng],
      ];

      const isPrimary = match.hospital.id === activeId;

      if (isPrimary) {
        // Outer glow line
        L.polyline(coords, {
          color: '#22D3EE',
          weight: 9,
          opacity: 0.2,
        }).addTo(layer);

        L.polyline(coords, {
          color: '#22D3EE',
          weight: 4,
          opacity: 0.95,
        }).addTo(layer);
      } else {
        L.polyline(coords, {
          color: '#38BDF8',
          weight: 2.5,
          opacity: 0.45,
          dashArray: '7, 8',
        }).addTo(layer);
      }
    }
  }, [topMatches, selectedHospitalId, routesByHospitalId, incident.lat, incident.lng]);

  // Render Markers (Ambulance, Incident, Top 3 Hospitals)
  useEffect(() => {
    const layer = markerLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    // Ambulance pulsing marker
    const ambIcon = L.divIcon({
      className: '',
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      html: `<div class="ambulance-marker-pulse w-7 h-7 rounded-full bg-cyan-400 border-2 border-slate-950 flex items-center justify-center shadow-lg">
        <span style="font-size:11px;font-weight:800;color:#0B0F19;">108</span>
      </div>`,
    });
    L.marker(ambulancePos, { icon: ambIcon })
      .bindPopup('<div class="text-xs"><strong class="text-cyan-400">Unit MH-01-108-A</strong><br/>En route / Standby</div>')
      .addTo(layer);

    // Incident pulsing marker
    const incIcon = L.divIcon({
      className: '',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
      html: `<div class="incident-marker-pulse w-6 h-6 rounded-full bg-rose-500 border-2 border-white flex items-center justify-center shadow-lg">
        <span style="font-size:11px;font-weight:800;color:white;">!</span>
      </div>`,
    });
    L.marker([incident.lat, incident.lng], { icon: incIcon })
      .bindPopup(
        `<div class="text-xs"><strong class="text-rose-400">${incident.emergencyType}</strong><br/>${incident.locationName}<br/>Severity: ${incident.severity}</div>`
      )
      .addTo(layer);

    // Top 3 Hospitals
    const activeId = selectedHospitalId ?? topMatches[0]?.hospital.id;
    topMatches.forEach((match, idx) => {
      const color =
        match.readiness === 'Ready'
          ? '#22C55E'
          : match.readiness === 'Limited'
          ? '#F59E0B'
          : '#94A3B8';
      const isSelected = match.hospital.id === activeId;
      const ring = isSelected ? 'box-shadow: 0 0 0 3px rgba(34,211,238,0.85);' : '';

      const hospIcon = L.divIcon({
        className: '',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        html: `<div style="background:${color};${ring}" class="w-8 h-8 rounded-xl border-2 border-slate-950 flex flex-col items-center justify-center text-slate-950 font-bold shadow-xl cursor-pointer">
          <span style="font-size:10px;line-height:1;">#${idx + 1}</span>
          <span style="font-size:9px;line-height:1;font-family:JetBrains Mono,monospace;">${match.score}</span>
        </div>`,
      });

      const marker = L.marker([match.hospital.lat, match.hospital.lng], { icon: hospIcon });
      marker.bindPopup(
        `<div class="text-xs space-y-0.5">
          <strong class="text-white">${match.hospital.shortName}</strong>
          <div class="text-cyan-300 font-mono">${match.etaMin}–${match.etaMax} min · ${match.distanceKm} km</div>
          <div class="text-slate-300">Score: ${match.score}/100 · ${match.readiness}</div>
        </div>`
      );
      marker.on('click', () => onSelectHospital(match.hospital.id));
      marker.addTo(layer);
    });
  }, [ambulancePos, incident, topMatches, selectedHospitalId, onSelectHospital]);

  const activeId = selectedHospitalId ?? topMatches[0]?.hospital.id;
  const activeRoute = activeId ? routesByHospitalId[activeId] : undefined;
  const activeMatch = topMatches.find((m) => m.hospital.id === activeId) ?? topMatches[0];

  return (
    <div className="relative w-full h-full min-h-[420px] rounded-2xl overflow-hidden border border-white/10 bg-[#0B0F19] shadow-2xl">
      <div ref={containerRef} className="w-full h-full min-h-[420px]" />

      {/* Top-left map hint */}
      <div className="pointer-events-none absolute top-3 left-14 z-[400] flex flex-wrap items-center gap-2">
        <div className="rounded-xl bg-slate-900/85 backdrop-blur-md border border-white/10 px-3 py-1.5 text-[11px] text-slate-300 shadow-lg">
          Click anywhere on map to move incident pin
        </div>

        {(activeRoute?.waterloggingAvoided || activeMatch?.waterloggingAvoided) && monsoonMode && (
          <div className="flex items-center gap-1.5 rounded-xl bg-rose-500/20 backdrop-blur-md border border-rose-400/40 px-3 py-1.5 text-[11px] font-semibold text-rose-200 shadow-lg">
            <Waves className="w-3.5 h-3.5 text-rose-400" />
            <span>Waterlogging avoided</span>
          </div>
        )}
      </div>

      {/* Bottom-left route telemetry pill */}
      {activeMatch && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 sm:right-auto z-[400] flex flex-wrap items-center gap-2">
          <div className="rounded-xl bg-slate-950/90 backdrop-blur-xl border border-cyan-400/30 px-3.5 py-2 shadow-xl flex items-center gap-3">
            <Navigation className="w-4 h-4 text-cyan-400 shrink-0" />
            <div className="text-xs">
              <div className="font-semibold text-white">
                Route to {activeMatch.hospital.shortName}
              </div>
              <div className="font-mono text-[11px] text-cyan-300">
                {activeMatch.etaMin}–{activeMatch.etaMax} min ·{' '}
                {activeRoute?.distanceKm ?? activeMatch.distanceKm} km
                <span className="text-slate-400 ml-2">
                  ({activeRoute?.source === 'osrm' ? 'OSRM Road' : 'Fallback Direct'})
                </span>
              </div>
            </div>
          </div>

          {activeRoute?.source === 'fallback' && (
            <div className="rounded-xl bg-amber-500/15 backdrop-blur-md border border-amber-400/30 px-2.5 py-1.5 text-[11px] text-amber-200 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>Distance-based ETA fallback</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
