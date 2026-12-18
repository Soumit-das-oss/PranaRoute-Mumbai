import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { MUMBAI_PRESETS } from '../data/mumbaiLocations';
import type { MatchingOutput } from '../lib/matching';
import type {
  EmergencyType,
  HospitalMatch,
  Incident,
  PreAlert,
  RouteResult,
  Severity,
} from '../types';
import { GoldenHourRing } from './GoldenHourRing';
import { MumbaiMap } from './MumbaiMap';

interface DispatchViewProps {
  incident: Incident;
  onUpdateIncident: (patch: Partial<Incident>) => void;
  ambulancePos: [number, number];
  matchingOutput: MatchingOutput;
  selectedHospitalId: string | null;
  onSelectHospital: (id: string) => void;
  routesByHospitalId: Record<string, RouteResult>;
  monsoonMode: boolean;
  activePreAlert: PreAlert | null;
  onSendPreAlert: (match: HospitalMatch) => void;
  onResetDeclined: () => void;
}

const EMERGENCY_TYPES: EmergencyType[] = [
  'Cardiac Arrest/STEMI',
  'Stroke',
  'Major Trauma',
  'Obstetric',
  'Other',
];

const SEVERITIES: Severity[] = ['Critical', 'Serious', 'Stable'];

function formatFreshness(lastUpdated: number, feedType: 'live' | 'stale' | 'none'): string {
  if (feedType === 'none') return 'Estimated · no live feed';
  const diffSec = Math.max(5, Math.floor((Date.now() - lastUpdated) / 1000));
  if (diffSec < 60) return `Live · ${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  return `${feedType === 'stale' ? 'Stale' : 'Live'} · ${diffMin}m ago`;
}

export const DispatchView: React.FC<DispatchViewProps> = ({
  incident,
  onUpdateIncident,
  ambulancePos,
  matchingOutput,
  selectedHospitalId,
  onSelectHospital,
  routesByHospitalId,
  monsoonMode,
  activePreAlert,
  onSendPreAlert,
  onResetDeclined,
}) => {
  const [expandedWhyId, setExpandedWhyId] = useState<string | null>(null);
  const [calledHospitalId, setCalledHospitalId] = useState<string | null>(null);

  const top3 = matchingOutput.ranked.slice(0, 3);
  const activeMatch =
    top3.find((m) => m.hospital.id === selectedHospitalId) ?? top3[0] ?? null;

  const handlePresetChange = (presetId: string) => {
    const preset = MUMBAI_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onUpdateIncident({
      locationName: preset.name,
      lat: preset.lat,
      lng: preset.lng,
    });
  };

  const handleMapClick = (lat: number, lng: number) => {
    onUpdateIncident({
      locationName: `Custom Pin (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
      lat,
      lng,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* LEFT PANEL: New Emergency Form */}
      <section className="lg:col-span-3 flex flex-col gap-3 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 p-4 shadow-xl">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-rose-400 font-semibold">
              108 Dispatch Intake
            </span>
            <h2 className="text-base font-bold text-white">New Emergency</h2>
          </div>
          <GoldenHourRing createdAt={incident.createdAt} size={58} />
        </div>

        {/* Location Preset */}
        <div className="space-y-1.5">
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <MapPin className="w-3.5 h-3.5 text-cyan-400" />
            Incident Location
          </label>
          <select
            value={
              MUMBAI_PRESETS.find((p) => p.name === incident.locationName)?.id ?? 'custom'
            }
            onChange={(e) => handlePresetChange(e.target.value)}
            className="w-full rounded-xl bg-slate-950/80 border border-white/10 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400/50"
          >
            {MUMBAI_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            {!MUMBAI_PRESETS.some((p) => p.name === incident.locationName) && (
              <option value="custom">{incident.locationName}</option>
            )}
          </select>
          <p className="text-[10px] text-slate-400 font-mono">
            {incident.lat.toFixed(4)}° N, {incident.lng.toFixed(4)}° E · Click map to move
          </p>
        </div>

        {/* Emergency Type */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300">Emergency Type</label>
          <div className="grid grid-cols-1 gap-1.5">
            {EMERGENCY_TYPES.map((type) => {
              const active = incident.emergencyType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => onUpdateIncident({ emergencyType: type })}
                  className={`text-left px-3 py-2 rounded-xl text-xs font-medium border transition cursor-pointer ${
                    active
                      ? 'bg-rose-500/15 border-rose-400/40 text-rose-200 shadow-sm'
                      : 'bg-slate-950/50 border-white/10 text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>

        {/* Severity */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300">Clinical Severity</label>
          <div className="grid grid-cols-3 gap-1.5">
            {SEVERITIES.map((sev) => {
              const active = incident.severity === sev;
              const style =
                sev === 'Critical'
                  ? active
                    ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                    : 'bg-slate-950/50 border-white/10 text-slate-400'
                  : sev === 'Serious'
                  ? active
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-950/50 border-white/10 text-slate-400'
                  : active
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-slate-950/50 border-white/10 text-slate-400';
              return (
                <button
                  key={sev}
                  type="button"
                  onClick={() => onUpdateIncident({ severity: sev })}
                  className={`py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${style}`}
                >
                  {sev}
                </button>
              );
            })}
          </div>
        </div>

        {/* Approx Age & Sex (No Name/ID) */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Approx. Age</label>
            <input
              type="number"
              min={1}
              max={110}
              value={incident.approxAge}
              onChange={(e) =>
                onUpdateIncident({
                  approxAge: Math.max(1, Math.min(110, Number(e.target.value) || 1)),
                })
              }
              className="w-full rounded-xl bg-slate-950/80 border border-white/10 px-3 py-1.5 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-400/50"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Sex</label>
            <div className="grid grid-cols-3 gap-1">
              {(['M', 'F', 'Other'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onUpdateIncident({ sex: s })}
                  className={`py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                    incident.sex === s
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-slate-950/50 border-white/10 text-slate-400'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-auto rounded-xl bg-slate-950/60 border border-white/10 p-2.5 text-[11px] text-slate-400 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            Privacy-first intake: no patient name, Aadhaar, or phone ID is collected or
            transmitted.
          </span>
        </div>
      </section>

      {/* CENTER PANEL: Full-Height Map */}
      <section className="lg:col-span-5 min-h-[460px] lg:min-h-[680px]">
        <MumbaiMap
          incident={incident}
          ambulancePos={ambulancePos}
          topMatches={top3}
          selectedHospitalId={selectedHospitalId}
          routesByHospitalId={routesByHospitalId}
          monsoonMode={monsoonMode}
          onMapClick={handleMapClick}
          onSelectHospital={onSelectHospital}
        />
      </section>

      {/* RIGHT PANEL: Recommended Hospitals */}
      <section className="lg:col-span-4 flex flex-col gap-3 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 p-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-semibold">
              Live Matching Engine
            </span>
            <h2 className="text-base font-bold text-white">Recommended Hospitals</h2>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Top {top3.length} of {matchingOutput.ranked.length} eligible
          </span>
        </div>

        {/* Nearest Hospital Redirection Banner */}
        {matchingOutput.redirectionBanner && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3 text-xs text-amber-200 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{matchingOutput.redirectionBanner}</span>
          </div>
        )}

        {/* Ranked Cards */}
        <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
          {top3.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-slate-950/50 p-6 text-center space-y-3">
              <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
              <p className="text-sm font-semibold text-white">
                No eligible hospitals available
              </p>
              <p className="text-xs text-slate-400">
                All capable facilities are currently marked full or declined. Reset overrides to
                restore routing.
              </p>
              <button
                type="button"
                onClick={onResetDeclined}
                className="rounded-xl bg-cyan-500/20 border border-cyan-400/40 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30 transition cursor-pointer"
              >
                Reset Hospital Overrides
              </button>
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
              {top3.map((match, index) => {
                const isSelected = activeMatch?.hospital.id === match.hospital.id;
                const isExpanded = expandedWhyId === match.hospital.id;
                const isPreAlerted =
                  activePreAlert?.hospitalId === match.hospital.id &&
                  activePreAlert.status !== 'declined' &&
                  activePreAlert.status !== 'rerouted';

                const readinessChip =
                  match.readiness === 'Ready'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : match.readiness === 'Limited'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : 'bg-slate-700/40 text-slate-300 border-slate-500/30';

                return (
                  <motion.div
                    layout
                    key={match.hospital.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.25 }}
                    onClick={() => onSelectHospital(match.hospital.id)}
                    className={`rounded-2xl border p-3.5 transition cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-500/10 border-cyan-400/50 shadow-lg shadow-cyan-500/10'
                        : 'bg-slate-950/60 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center justify-center rounded-lg bg-white/10 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">
                            #{index + 1}
                          </span>
                          <h3 className="text-sm font-bold text-white truncate">
                            {match.hospital.shortName}
                          </h3>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {match.hospital.area} · {match.hospital.tier}
                        </p>
                      </div>

                      {/* Score */}
                      <div className="text-right shrink-0">
                        <div className="font-mono text-lg font-bold text-cyan-300 leading-none">
                          {match.score}
                          <span className="text-[10px] text-slate-400 font-normal">/100</span>
                        </div>
                        <span
                          className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${readinessChip}`}
                        >
                          {match.readiness}
                        </span>
                      </div>
                    </div>

                    {/* ETA + Distance + Freshness */}
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 font-mono">
                        <span className="text-white font-semibold">
                          {match.etaMin}–{match.etaMax} min
                        </span>
                        <span className="text-slate-500">·</span>
                        <span className="text-slate-300">{match.distanceKm} km</span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-mono ${
                          match.hospital.feedType === 'live'
                            ? 'text-emerald-400'
                            : match.hospital.feedType === 'stale'
                            ? 'text-amber-400'
                            : 'text-slate-400'
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        {formatFreshness(match.hospital.lastUpdated, match.hospital.feedType)}
                      </span>
                    </div>

                    {/* Unverified Call-to-Confirm */}
                    {match.hospital.feedType === 'none' && (
                      <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-amber-500/10 border border-amber-400/25 px-2.5 py-1.5">
                        <span className="text-[10px] font-medium text-amber-200">
                          Unverified, call to confirm
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCalledHospitalId(match.hospital.id);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 px-2 py-1 text-[10px] font-semibold text-amber-200 transition cursor-pointer"
                        >
                          <Phone className="w-3 h-3" />
                          {calledHospitalId === match.hospital.id ? 'Calling…' : 'Call hospital'}
                        </button>
                      </div>
                    )}

                    {/* Active Pre-Alert Live Checklist Sync */}
                    {isPreAlerted && activePreAlert && (
                      <div className="mt-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-2 text-[11px]">
                        <div className="flex items-center justify-between text-emerald-300 font-semibold mb-1">
                          <span className="flex items-center gap-1">
                            <UserCheck className="w-3.5 h-3.5" />
                            Pre-Alert {activePreAlert.status === 'accepted' ? 'Accepted' : 'Sent'}
                          </span>
                          <span className="font-mono text-[10px]">
                            {
                              Object.values(activePreAlert.checklist).filter(Boolean).length
                            }
                            /5 Ready
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {activePreAlert.checklist.cathLabReady && (
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-200">
                              Cath Lab ✓
                            </span>
                          )}
                          {activePreAlert.checklist.icuBedReserved && (
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-200">
                              ICU Bed ✓
                            </span>
                          )}
                          {activePreAlert.checklist.traumaTeamAlerted && (
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-200">
                              Team Alerted ✓
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Why this hospital? Expandable */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedWhyId(isExpanded ? null : match.hospital.id);
                      }}
                      className="mt-2.5 flex items-center justify-between w-full text-[11px] text-cyan-300 hover:text-cyan-200 transition cursor-pointer"
                    >
                      <span>Why this hospital?</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="mt-2 pt-2 border-t border-white/10 text-[11px] text-slate-300 space-y-1.5">
                        <p className="text-slate-200">{match.whySummary}</p>
                        <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px] text-slate-400">
                          <span>Clinical Fit: {match.capabilityFit}/40</span>
                          <span>Resources: {match.resourceScore}/25</span>
                          <span>ETA Score: {match.etaScore}/25</span>
                          <span>Confidence: {match.confidenceScore}/10</span>
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>

        {/* Confirm & Send Pre-Alert */}
        <button
          type="button"
          disabled={!activeMatch}
          onClick={() => activeMatch && onSendPreAlert(activeMatch)}
          className="w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-sm py-3.5 px-4 shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 transition cursor-pointer"
        >
          {activePreAlert &&
          activeMatch &&
          activePreAlert.hospitalId === activeMatch.hospital.id &&
          activePreAlert.status !== 'declined' ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Pre-Alert Active ({activeMatch.hospital.shortName})
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Confirm &amp; Send Pre-Alert
            </>
          )}
        </button>
      </section>
    </div>
  );
};
