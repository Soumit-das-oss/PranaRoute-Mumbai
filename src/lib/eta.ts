import { MONSOON_FLOOD_ZONES } from '../data/mumbaiLocations';
import type { Hospital, RouteResult } from '../types';

const EARTH_RADIUS_KM = 6371;

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Returns traffic multiplier for Mumbai arterial corridors based on time of day (minutes since midnight).
 * Peak windows: 08:00–11:00 (480–660) and 17:00–21:00 (1020–1260).
 */
export function getTrafficMultiplier(
  timeOfDayMinutes: number,
  corridor: Hospital['corridor']
): number {
  const hour = timeOfDayMinutes / 60;
  const isMorningPeak = hour >= 8 && hour <= 11;
  const isEveningPeak = hour >= 17 && hour <= 21;
  const isShoulder = (hour > 11 && hour < 17) || (hour > 21 && hour <= 23);

  const corridorWeight: Record<Hospital['corridor'], number> = {
    WEH: 1.55,
    LBS: 1.52,
    JVLR: 1.48,
    EEH: 1.38,
    Central: 1.42,
    'Sion-Panvel': 1.32,
  };

  if (isEveningPeak) return corridorWeight[corridor];
  if (isMorningPeak) return corridorWeight[corridor] - 0.08;
  if (isShoulder) return 1.18;
  return 0.92; // Late night / early morning free-flow
}

/**
 * Checks whether a segment between two points passes near any active Mumbai monsoon flood zone.
 */
export function intersectsFloodZone(
  from: [number, number],
  to: [number, number]
): boolean {
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lat = from[0] + (to[0] - from[0]) * t;
    const lng = from[1] + (to[1] - from[1]) * t;
    for (const zone of MONSOON_FLOOD_ZONES) {
      const distMeters = haversineKm(lat, lng, zone.lat, zone.lng) * 1000;
      if (distMeters <= zone.radiusMeters * 1.4) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Computes an ETA range (min–max minutes) from base OSRM/distance minutes,
 * Mumbai corridor traffic, and monsoon waterlogging multiplier.
 */
export function computeEtaRange(
  baseMinutes: number,
  corridor: Hospital['corridor'],
  timeOfDayMinutes: number,
  monsoonMode: boolean,
  detourPenaltyMin = 0
): { etaMin: number; etaMax: number; trafficMultiplier: number; monsoonMultiplier: number } {
  const trafficMultiplier = getTrafficMultiplier(timeOfDayMinutes, corridor);
  const monsoonMultiplier = monsoonMode ? 1.24 : 1.0;

  // Ambulance siren priority shaves ~18% off civilian peak delay, but congestion still bounds speed
  const effectiveTraffic = 1 + (trafficMultiplier - 1) * 0.82;
  const adjusted = baseMinutes * effectiveTraffic * monsoonMultiplier + detourPenaltyMin;

  const etaMin = Math.max(3, Math.round(adjusted * 0.88));
  const etaMax = Math.max(etaMin + 2, Math.round(adjusted * 1.18));

  return {
    etaMin,
    etaMax,
    trafficMultiplier,
    monsoonMultiplier,
  };
}

/**
 * Fetches a driving route from the public OSRM demo server.
 * Falls back to a straight-line polyline and distance-based ETA on failure or offline mode.
 */
export async function fetchOsrmRoute(
  from: [number, number],
  to: [number, number],
  options: { monsoonMode: boolean; offlineMode: boolean }
): Promise<RouteResult> {
  const straightDistanceKm = haversineKm(from[0], from[1], to[0], to[1]);
  const roadDistanceKm = Math.max(0.8, straightDistanceKm * 1.28);
  const fallbackBaseMin = (roadDistanceKm / 26) * 60; // ~26 km/h urban baseline
  const floodHit = options.monsoonMode && intersectsFloodZone(from, to);

  const buildFallback = (): RouteResult => {
    const coords: [number, number][] = floodHit
      ? [
          from,
          // Slight midpoint offset to visually represent detour around waterlogged arterial
          [(from[0] + to[0]) / 2 + 0.008, (from[1] + to[1]) / 2 + 0.008],
          to,
        ]
      : [from, to];

    return {
      coordinates: coords,
      distanceKm: Number((roadDistanceKm * (floodHit ? 1.15 : 1)).toFixed(1)),
      baseDurationMin: Number((fallbackBaseMin * (floodHit ? 1.14 : 1)).toFixed(1)),
      source: 'fallback',
      waterloggingAvoided: floodHit,
    };
  };

  if (options.offlineMode) {
    return buildFallback();
  }

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 3500);

    const url = `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timeoutId);

    if (!res.ok) {
      return buildFallback();
    }

    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route?.geometry?.coordinates?.length) {
      return buildFallback();
    }

    const coordinates: [number, number][] = route.geometry.coordinates.map(
      ([lng, lat]: [number, number]) => [lat, lng]
    );

    const distanceKm = Number((route.distance / 1000).toFixed(1));
    const baseDurationMin = Number((route.duration / 60).toFixed(1));

    return {
      coordinates,
      distanceKm,
      baseDurationMin,
      source: 'osrm',
      waterloggingAvoided: floodHit,
    };
  } catch {
    return buildFallback();
  }
}
