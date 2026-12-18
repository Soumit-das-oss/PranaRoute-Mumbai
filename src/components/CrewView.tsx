import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CornerUpRight,
  HeartPulse,
  RefreshCw,
  Signal,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { HospitalMatch, Incident, PatientVitals, PreAlert } from '../types';

interface CrewViewProps {
  incident: Incident;
  activeMatch: HospitalMatch | null;
  activePreAlert: PreAlert | null;
  offlineMode: boolean;
  onToggleOffline: () => void;
  queuedVitalsCount: number;
  latestVitals: PatientVitals;
  onSubmitVitals: (vitals: PatientVitals) => void;
  onReroute: () => void;
}

export const CrewView: React.FC<CrewViewProps> = ({
  incident,
  activeMatch,
  activePreAlert,
  offlineMode,
  onToggleOffline,
  queuedVitalsCount,
  latestVitals,
  onSubmitVitals,
  onReroute,
}) => {
  const [showVitalsSheet, setShowVitalsSheet] = useState(false);
  const [hr, setHr] = useState(latestVitals.hr);
  const [bpSys, setBpSys] = useState(latestVitals.bpSys);
  const [bpDia, setBpDia] = useState(latestVitals.bpDia);
  const [spo2, setSpo2] = useState(latestVitals.spo2);
  const [gcs, setGcs] = useState(latestVitals.gcs);

  const [countdownSec, setCountdownSec] = useState(
    () => (activeMatch?.etaMin ?? 14) * 60
  );

  useEffect(() => {
    setCountdownSec((activeMatch?.etaMin ?? 14) * 60);
  }, [activeMatch?.hospital.id, activeMatch?.etaMin]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdownSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const mins = Math.floor(countdownSec / 60);
  const secs = countdownSec % 60;

  const nextTurnInstruction = activeMatch
    ? `In 400 m, merge onto ${activeMatch.hospital.corridor} corridor toward ${activeMatch.hospital.area}`
    : 'Awaiting dispatch destination assignment';

  const handleSaveVitals = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitVitals({
      hr,
      bpSys,
      bpDia,
      spo2,
      gcs,
      timestamp: Date.now(),
    });
    setShowVitalsSheet(false);
  };

  return (
    <div className="flex flex-col items-center justify-center py-4 px-2">
      {/* Phone Frame Mockup */}
      <div className="relative w-full max-w-[400px] rounded-[42px] border-[6px] border-slate-800 bg-[#0B0F19] shadow-[0_25px_70px_-15px_rgba(0,0,0,0.85)] overflow-hidden">
        {/* Dynamic Island / Speaker */}
        <div className="flex items-center justify-between px-6 pt-3 pb-2 bg-slate-950/90 text-[11px] font-mono text-slate-300">
          <span>108-CREW</span>
          <div className="w-24 h-5 rounded-full bg-black border border-white/10" />
          <div className="flex items-center gap-1.5">
            <Signal className="w-3.5 h-3.5 text-emerald-400" />
            <span>94%</span>
          </div>
        </div>

        {/* Offline Mode Toggle Bar */}
        <div className="px-4 py-2 bg-slate-900/80 border-y border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            {offlineMode ? (
              <WifiOff className="w-4 h-4 text-amber-400" />
            ) : (
              <Wifi className="w-4 h-4 text-emerald-400" />
            )}
            <span className="font-medium text-slate-200">
              {offlineMode ? 'Tunnel / Offline Mode' : '4G/5G Telemetry Live'}
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleOffline}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition cursor-pointer ${
              offlineMode ? 'bg-amber-500' : 'bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                offlineMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Offline Banner */}
        {offlineMode && (
          <div className="bg-amber-500/15 border-b border-amber-400/30 px-4 py-2.5 text-xs text-amber-200 space-y-1">
            <div className="flex items-start gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>Connection lost, using cached route and last known hospital status</span>
            </div>
            {queuedVitalsCount > 0 && (
              <div className="font-mono text-[11px] text-amber-300 pl-6">
                {queuedVitalsCount} {queuedVitalsCount === 1 ? 'update' : 'updates'} queued,
                will sync on reconnect
              </div>
            )}
          </div>
        )}

        {/* Main Glanceable Crew Content */}
        <div className="p-4 space-y-3.5 min-h-[540px] flex flex-col">
          {/* Case Pill */}
          <div className="flex items-center justify-between text-xs">
            <span className="rounded-full bg-rose-500/15 border border-rose-400/35 px-2.5 py-1 font-semibold text-rose-300">
              {incident.emergencyType} · {incident.severity}
            </span>
            <span className="font-mono text-slate-400">
              {incident.approxAge}y {incident.sex}
            </span>
          </div>

          {/* Destination & ETA Card */}
          <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-cyan-400/30 p-4 shadow-lg">
            <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
              Destination Hospital
            </div>
            <h3 className="text-xl font-bold text-white mt-0.5 leading-tight">
              {activeMatch ? activeMatch.hospital.shortName : 'No Hospital Selected'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {activeMatch ? `${activeMatch.hospital.area} · ${activeMatch.distanceKm} km` : '—'}
            </p>

            <div className="mt-4 flex items-baseline justify-between border-t border-white/10 pt-3">
              <div>
                <div className="text-[10px] uppercase text-slate-400">ETA Countdown</div>
                <div className="font-mono text-4xl font-bold text-cyan-300 tracking-tight">
                  {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase text-slate-400">Pre-Alert</div>
                <span
                  className={`inline-block mt-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    activePreAlert?.status === 'accepted'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : activePreAlert
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {activePreAlert?.status === 'accepted'
                    ? 'Accepted'
                    : activePreAlert
                    ? 'Sent'
                    : 'Standby'}
                </span>
              </div>
            </div>
          </div>

          {/* Next-Turn Navigation Banner */}
          <div className="rounded-2xl bg-cyan-500/15 border border-cyan-400/35 p-3.5 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-cyan-400 text-slate-950 flex items-center justify-center shrink-0">
              <CornerUpRight className="w-6 h-6" />
            </div>
            <p className="text-xs font-semibold text-cyan-100 leading-snug">
              {nextTurnInstruction}
            </p>
          </div>

          {/* Latest Vitals Strip */}
          <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Activity className="w-3 h-3 text-rose-400" /> Latest Vitals
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                {new Date(latestVitals.timestamp).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center font-mono">
              <div className="rounded-xl bg-slate-950/70 p-2">
                <div className="text-[9px] text-slate-400">HR</div>
                <div className="text-sm font-bold text-rose-300">{latestVitals.hr}</div>
              </div>
              <div className="rounded-xl bg-slate-950/70 p-2">
                <div className="text-[9px] text-slate-400">BP</div>
                <div className="text-sm font-bold text-slate-100">
                  {latestVitals.bpSys}/{latestVitals.bpDia}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/70 p-2">
                <div className="text-[9px] text-slate-400">SpO2</div>
                <div className="text-sm font-bold text-cyan-300">{latestVitals.spo2}%</div>
              </div>
              <div className="rounded-xl bg-slate-950/70 p-2">
                <div className="text-[9px] text-slate-400">GCS</div>
                <div className="text-sm font-bold text-emerald-300">{latestVitals.gcs}/15</div>
              </div>
            </div>
          </div>

          {/* One-Tap Actions */}
          <div className="mt-auto grid grid-cols-1 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowVitalsSheet(true)}
              className="w-full rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm py-3.5 flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 transition cursor-pointer"
            >
              <HeartPulse className="w-4 h-4" />
              Update Patient Vitals
            </button>

            <button
              type="button"
              onClick={onReroute}
              className="w-full rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 font-semibold text-xs py-3 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reroute / Hospital Declined
            </button>
          </div>
        </div>

        {/* Vitals Bottom Sheet inside Phone Frame */}
        {showVitalsSheet && (
          <div className="absolute inset-0 z-20 bg-black/75 backdrop-blur-sm flex items-end">
            <form
              onSubmit={handleSaveVitals}
              className="w-full rounded-t-3xl bg-slate-900 border-t border-white/15 p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white">Update Patient Vitals</h4>
                <button
                  type="button"
                  onClick={() => setShowVitalsSheet(false)}
                  className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-400">Heart Rate (bpm)</span>
                  <input
                    type="number"
                    min={30}
                    max={220}
                    value={hr}
                    onChange={(e) => setHr(Number(e.target.value))}
                    className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 font-mono text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">SpO2 (%)</span>
                  <input
                    type="number"
                    min={50}
                    max={100}
                    value={spo2}
                    onChange={(e) => setSpo2(Number(e.target.value))}
                    className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 font-mono text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">BP Systolic</span>
                  <input
                    type="number"
                    min={50}
                    max={250}
                    value={bpSys}
                    onChange={(e) => setBpSys(Number(e.target.value))}
                    className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 font-mono text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">BP Diastolic</span>
                  <input
                    type="number"
                    min={30}
                    max={150}
                    value={bpDia}
                    onChange={(e) => setBpDia(Number(e.target.value))}
                    className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 font-mono text-white"
                  />
                </label>
                <label className="col-span-2 space-y-1">
                  <span className="text-slate-400">GCS Score (3–15)</span>
                  <input
                    type="range"
                    min={3}
                    max={15}
                    value={gcs}
                    onChange={(e) => setGcs(Number(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                  <div className="text-right font-mono text-cyan-300">{gcs} / 15</div>
                </label>
              </div>

              <button
                type="submit"
                className="w-full rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm py-3 transition cursor-pointer"
              >
                {offlineMode ? 'Queue Vitals Update (Offline)' : 'Transmit Vitals to Hospital'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
