export type EmergencyType =
  | 'Stroke'
  | 'Cardiac Arrest/STEMI'
  | 'Major Trauma'
  | 'Obstetric'
  | 'Other';

export type Severity = 'Critical' | 'Serious' | 'Stable';

export type FeedType = 'live' | 'stale' | 'none';

export type ReadinessStatus = 'Ready' | 'Limited' | 'Unknown';

export type RoleTab = 'dispatch' | 'crew' | 'hospital';

export interface BloodInventory {
  'O-': number;
  'O+': number;
  'A+': number;
  'B+': number;
  'AB+': number;
}

export interface SpecialistsOnDuty {
  cardiologist: boolean;
  neurologist: boolean;
  neurosurgeon: boolean;
  traumaSurgeon: boolean;
  obstetrician: boolean;
}

export interface HospitalFacilities {
  cathLab: boolean;
  ctScanner: boolean;
  traumaCentre: boolean;
  nicu: boolean;
}

export interface Hospital {
  id: string;
  name: string;
  shortName: string;
  area: string;
  lat: number;
  lng: number;
  phone: string;
  tier: 'Tertiary Public' | 'Tertiary Private' | 'Peripheral';
  corridor: 'WEH' | 'EEH' | 'LBS' | 'JVLR' | 'Sion-Panvel' | 'Central';
  icuBedsFree: number;
  icuBedsTotal: number;
  ventilatorsFree: number;
  bloodAvailable: BloodInventory;
  specialists: SpecialistsOnDuty;
  facilities: HospitalFacilities;
  lastUpdated: number;
  feedType: FeedType;
  isFullOverride?: boolean;
}

export interface Incident {
  id: string;
  locationName: string;
  lat: number;
  lng: number;
  emergencyType: EmergencyType;
  severity: Severity;
  approxAge: number;
  sex: 'M' | 'F' | 'Other';
  createdAt: number;
}

export interface PatientVitals {
  hr: number;
  bpSys: number;
  bpDia: number;
  spo2: number;
  gcs: number;
  timestamp: number;
}

export interface RouteResult {
  coordinates: [number, number][];
  distanceKm: number;
  baseDurationMin: number;
  source: 'osrm' | 'fallback';
  waterloggingAvoided: boolean;
}

export interface HospitalMatch {
  hospital: Hospital;
  score: number;
  readiness: ReadinessStatus;
  etaMin: number;
  etaMax: number;
  baseMinutes: number;
  distanceKm: number;
  waterloggingAvoided: boolean;
  reasons: string[];
  whySummary: string;
  capabilityFit: number;
  resourceScore: number;
  etaScore: number;
  confidenceScore: number;
  nearestComparisonNote?: string;
}

export interface PreAlertChecklist {
  traumaTeamAlerted: boolean;
  cathLabReady: boolean;
  ctScannerFree: boolean;
  icuBedReserved: boolean;
  bloodBankNotified: boolean;
}

export interface PreAlert {
  id: string;
  hospitalId: string;
  hospitalName: string;
  incident: Incident;
  etaMin: number;
  etaMax: number;
  status: 'pending' | 'accepted' | 'declined' | 'rerouted';
  checklist: PreAlertChecklist;
  sentAt: number;
  vitalsHistory: PatientVitals[];
}

export interface AuditEvent {
  id: string;
  timestamp: number;
  type:
    | 'alert_sent'
    | 'accepted'
    | 'declined'
    | 'rerouted'
    | 'vitals_synced'
    | 'hospital_full'
    | 'offline_queued';
  message: string;
  detail?: string;
}

export interface FloodZone {
  id: string;
  name: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  severity: 'High' | 'Moderate';
}
