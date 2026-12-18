import type { FloodZone, Incident } from '../types';

export interface LocationPreset {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
}

export const MUMBAI_PRESETS: LocationPreset[] = [
  { id: 'ghatkopar', name: 'Ghatkopar (LBS / Pant Nagar)', area: 'Ghatkopar East', lat: 19.0860, lng: 72.9090 },
  { id: 'kurla', name: 'Kurla (LBS Marg Junction)', area: 'Kurla West', lat: 19.0726, lng: 72.8845 },
  { id: 'andheri', name: 'Andheri (WEH Metro)', area: 'Andheri East', lat: 19.1197, lng: 72.8464 },
  { id: 'dadar', name: 'Dadar (TT Circle)', area: 'Dadar East', lat: 19.0178, lng: 72.8478 },
  { id: 'thane', name: 'Thane (Teen Hath Naka)', area: 'Thane West', lat: 19.1943, lng: 72.9665 },
  { id: 'vashi', name: 'Vashi (Sion-Panvel Expy)', area: 'Navi Mumbai', lat: 19.0771, lng: 72.9986 },
];

export const MONSOON_FLOOD_ZONES: FloodZone[] = [
  {
    id: 'hindmata',
    name: 'Hindmata Waterlogging Zone',
    lat: 19.0095,
    lng: 72.8423,
    radiusMeters: 650,
    severity: 'High',
  },
  {
    id: 'kurla-lbs',
    name: 'Kurla–Sion LBS Flooding',
    lat: 19.0645,
    lng: 72.8780,
    radiusMeters: 750,
    severity: 'High',
  },
  {
    id: 'andheri-subway',
    name: 'Andheri Subway Submerged',
    lat: 19.1180,
    lng: 72.8495,
    radiusMeters: 550,
    severity: 'High',
  },
];

export const INITIAL_DEMO_INCIDENT: Incident = {
  id: 'INC-108-4821',
  locationName: 'Ghatkopar (LBS / Pant Nagar)',
  lat: 19.0860,
  lng: 72.9090,
  emergencyType: 'Cardiac Arrest/STEMI',
  severity: 'Critical',
  approxAge: 58,
  sex: 'M',
  createdAt: Date.now(),
};

// Ambulance starts slightly north-west of the incident in Ghatkopar/Vikhroli
export const INITIAL_AMBULANCE_POS: [number, number] = [19.0928, 72.9154];
