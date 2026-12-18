import type { Hospital, HospitalMatch, Incident, ReadinessStatus } from '../types';
import { computeEtaRange, haversineKm, intersectsFloodZone } from './eta';

export interface MatchHospitalsParams {
  hospitals: Hospital[];
  incident: Incident;
  timeOfDayMinutes: number;
  monsoonMode: boolean;
  declinedHospitalIds?: string[];
}

export interface MatchingOutput {
  ranked: HospitalMatch[];
  nearestHospital: {
    hospital: Hospital;
    distanceKm: number;
    etaMin: number;
    etaMax: number;
    missingCapability?: string;
  } | null;
  redirectionBanner: string | null;
}

/**
 * Evaluates whether a hospital meets the mandatory clinical capability hard filter
 * for a given emergency type, and returns missing capability label if not.
 */
function checkClinicalCapability(
  hospital: Hospital,
  emergencyType: Incident['emergencyType']
): { eligible: boolean; fitScore: number; missing?: string; highlights: string[] } {
  const highlights: string[] = [];

  switch (emergencyType) {
    case 'Cardiac Arrest/STEMI': {
      if (!hospital.facilities.cathLab || !hospital.specialists.cardiologist) {
        const missing = !hospital.facilities.cathLab
          ? 'a Cath Lab'
          : 'an on-duty Cardiologist';
        return { eligible: false, fitScore: 0, missing, highlights };
      }
      highlights.push('Cath lab open', 'Cardiologist on duty');
      return { eligible: true, fitScore: 40, highlights };
    }

    case 'Stroke': {
      if (!hospital.facilities.ctScanner || !hospital.specialists.neurologist) {
        const missing = !hospital.facilities.ctScanner
          ? 'a CT Scanner'
          : 'an on-duty Neurologist';
        return { eligible: false, fitScore: 0, missing, highlights };
      }
      highlights.push('CT scanner ready', 'Neurologist on duty');
      const neuroBonus = hospital.specialists.neurosurgeon ? 4 : 0;
      if (hospital.specialists.neurosurgeon) {
        highlights.push('Neurosurgeon available');
      }
      return { eligible: true, fitScore: 36 + neuroBonus, highlights };
    }

    case 'Major Trauma': {
      if (!hospital.facilities.traumaCentre || !hospital.specialists.traumaSurgeon) {
        const missing = !hospital.facilities.traumaCentre
          ? 'a Level-1 Trauma Centre'
          : 'an on-duty Trauma Surgeon';
        return { eligible: false, fitScore: 0, missing, highlights };
      }
      highlights.push('Trauma centre active', 'Trauma surgeon on duty');
      const neuroBonus = hospital.specialists.neurosurgeon ? 4 : 0;
      return { eligible: true, fitScore: 36 + neuroBonus, highlights };
    }

    case 'Obstetric': {
      if (!hospital.specialists.obstetrician || !hospital.facilities.nicu) {
        const missing = !hospital.specialists.obstetrician
          ? 'an on-duty Obstetrician'
          : 'a NICU';
        return { eligible: false, fitScore: 0, missing, highlights };
      }
      highlights.push('Obstetrician on duty', 'NICU ready');
      return { eligible: true, fitScore: 40, highlights };
    }

    case 'Other':
    default: {
      if (!hospital.facilities.ctScanner) {
        return { eligible: false, fitScore: 0, missing: 'a CT Scanner', highlights };
      }
      highlights.push('Emergency & CT ready');
      return { eligible: true, fitScore: 35, highlights };
    }
  }
}

/**
 * Pure hospital matching function for PranaRoute Mumbai.
 *
 * Score (0–100) =
 *   Clinical capability fit (0–40, hard filter if mandatory capability absent)
 * + Resource availability (0–25: ICU beds, ventilators, O-negative/O+ blood)
 * + ETA & Golden-Hour proximity (0–25: traffic & monsoon adjusted)
 * + Data confidence (0–10: live=10, stale=5, none=1)
 */
export function matchHospitals({
  hospitals,
  incident,
  timeOfDayMinutes,
  monsoonMode,
  declinedHospitalIds = [],
}: MatchHospitalsParams): MatchingOutput {
  const incidentPoint: [number, number] = [incident.lat, incident.lng];

  // Track geographically nearest hospital for the redirection comparison banner
  let nearestRaw: {
    hospital: Hospital;
    distanceKm: number;
    etaMin: number;
    etaMax: number;
    missing?: string;
  } | null = null;

  const candidates: HospitalMatch[] = [];

  for (const hospital of hospitals) {
    const straightKm = haversineKm(incident.lat, incident.lng, hospital.lat, hospital.lng);
    const roadKm = Number(Math.max(0.8, straightKm * 1.28).toFixed(1));
    const floodHit =
      monsoonMode && intersectsFloodZone(incidentPoint, [hospital.lat, hospital.lng]);
    const baseMin = (roadKm / 26) * 60;
    const { etaMin, etaMax } = computeEtaRange(
      baseMin,
      hospital.corridor,
      timeOfDayMinutes,
      monsoonMode,
      floodHit ? 5 : 0
    );

    const capability = checkClinicalCapability(hospital, incident.emergencyType);

    if (!nearestRaw || straightKm < nearestRaw.distanceKm) {
      nearestRaw = {
        hospital,
        distanceKm: roadKm,
        etaMin,
        etaMax,
        missing: capability.missing,
      };
    }

    // Hard filters: declined by hospital, simulated "goes full", or zero ICU beds on a live/stale feed
    if (declinedHospitalIds.includes(hospital.id)) continue;
    if (hospital.isFullOverride) continue;
    if (hospital.feedType !== 'none' && hospital.icuBedsFree <= 0) continue;
    if (!capability.eligible) continue;

    // For feedType === 'none', use conservative historical capacity estimates
    const effectiveIcu = hospital.feedType === 'none' ? 2 : hospital.icuBedsFree;
    const effectiveVents = hospital.feedType === 'none' ? 2 : hospital.ventilatorsFree;
    const effectiveONeg =
      hospital.feedType === 'none' ? 2 : hospital.bloodAvailable['O-'];

    // 1. Resource score (0–25)
    const icuPts = Math.min(13, effectiveIcu * 2.5);
    const ventPts = Math.min(7, effectiveVents * 1.8);
    const bloodPts = Math.min(5, effectiveONeg * 1.2);
    const resourceScore = Math.round(icuPts + ventPts + bloodPts);

    // 2. ETA score (0–25) — steeper decay for Critical cases
    const midEta = (etaMin + etaMax) / 2;
    const decayRate = incident.severity === 'Critical' ? 0.65 : 0.48;
    const etaScore = Math.max(2, Math.round(25 - Math.max(0, midEta - 6) * decayRate));

    // 3. Data confidence score (0–10)
    const confidenceScore =
      hospital.feedType === 'live' ? 10 : hospital.feedType === 'stale' ? 5 : 1;

    const totalScore = Math.min(
      99,
      Math.max(15, capability.fitScore + resourceScore + etaScore + confidenceScore)
    );

    // Readiness chip
    let readiness: ReadinessStatus = 'Ready';
    if (hospital.feedType === 'none') {
      readiness = 'Unknown';
    } else if (hospital.feedType === 'stale' || effectiveIcu <= 2 || effectiveVents <= 1) {
      readiness = 'Limited';
    }

    const reasons = [...capability.highlights];
    if (hospital.feedType === 'none') {
      reasons.push('Unverified capacity — call to confirm');
    } else {
      reasons.push(`${hospital.icuBedsFree} ICU beds free`);
      if (hospital.ventilatorsFree > 0) {
        reasons.push(`${hospital.ventilatorsFree} ventilators free`);
      }
    }
    if (floodHit) {
      reasons.push('Waterlogging detour factored');
    }

    const deltaVsNearest = nearestRaw ? Math.round(midEta - (nearestRaw.etaMin + nearestRaw.etaMax) / 2) : 0;
    const etaDeltaText =
      deltaVsNearest > 1 ? `ETA +${deltaVsNearest} min vs nearest` : 'Fastest capable route';

    const whySummary = `${reasons.slice(0, 3).join(', ')} · ${etaDeltaText}`;

    candidates.push({
      hospital,
      score: totalScore,
      readiness,
      etaMin,
      etaMax,
      baseMinutes: Math.round(baseMin),
      distanceKm: roadKm,
      waterloggingAvoided: floodHit,
      reasons,
      whySummary,
      capabilityFit: capability.fitScore,
      resourceScore,
      etaScore,
      confidenceScore,
    });
  }

  candidates.sort((a, b) => b.score - a.score);

  let redirectionBanner: string | null = null;
  if (nearestRaw && candidates.length > 0) {
    const top = candidates[0];
    if (nearestRaw.hospital.id !== top.hospital.id && nearestRaw.missing) {
      // Secondary transfer in Mumbai typically wastes ~25–35 min of golden hour
      const savedMinutes = 26;
      redirectionBanner = `Nearest hospital (${nearestRaw.hospital.shortName}) lacks ${nearestRaw.missing}, so secondary redirection was avoided — saving ~${savedMinutes} min to definitive care.`;
    } else if (nearestRaw.hospital.id !== top.hospital.id && nearestRaw.hospital.isFullOverride) {
      redirectionBanner = `Nearest hospital (${nearestRaw.hospital.shortName}) is at full ICU capacity — routed directly to ${top.hospital.shortName}.`;
    }
  }

  return {
    ranked: candidates,
    nearestHospital: nearestRaw
      ? {
          hospital: nearestRaw.hospital,
          distanceKm: nearestRaw.distanceKm,
          etaMin: nearestRaw.etaMin,
          etaMax: nearestRaw.etaMax,
          missingCapability: nearestRaw.missing,
        }
      : null,
    redirectionBanner,
  };
}
