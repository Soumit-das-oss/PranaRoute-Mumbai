import React from 'react';
import {
  Activity,
  Ambulance,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { PatientVitals, PreAlert, PreAlertChecklist } from '../types';

interface HospitalViewProps {
  activePreAlert: PreAlert | null;
  onToggleChecklist: (key: keyof PreAlertChecklist) => void;
  onAcceptAlert: () => void;
  onDeclineAlert: () => void;
  onSwitchToDispatch: () => void;
}

function getAgeBand(age: number): string {
  const lower = Math.floor(age / 10) * 10;
  return `${lower}–${lower + 10} yrs`;
}

const VitalsSparkline: React.FC<{ history: PatientVitals[] }> = ({ history }) => {
  const width = 180;
  const height = 44;
  const points = history.slice(-10);

  if (points.length < 2) {
    return (
      <div className="h-[44px] flex items-center text-[11px] font-mono text-slate-500">
        Awaiting trend points…
      </div>
    );
  }

  const hrs = points.map((p) => p.hr);
  const minHr = Math.min(...hrs) - 5;
  const maxHr = Math.max(...hrs) + 5;
  const range = Math.max(10, maxHr - minHr);

  const svgPoints = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * width;
      const y = height - ((p.hr - minHr) / range) * (height - 8) - 4;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const latest = points[points.length - 1];

  return (
    <div className="flex items-center gap-3">
      <svg width={width} height={height} className="overflow-visible">
        <polyline
          fill="none"
          stroke="#FF4D4F"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={svgPoints}
        />
      </svg>
      <div className="font-mono text-xs text-right">
        <div className="text-rose-300 font-bold">{latest.hr} bpm</div>
        <div className="text-cyan-300 text-[11px]">SpO2 {latest.spo2}%</div>
      </div>
    </div>
  );
};

const CHECKLIST_ITEMS: { key: keyof PreAlertChecklist; label: string }[] = [
  { key: 'traumaTeamAlerted', label: 'Trauma / Code team alerted' },
  { key: 'cathLabReady', label: 'Cath lab ready' },
  { key: 'ctScannerFree', label: 'CT scanner free' },
  { key: 'icuBedReserved', label: 'ICU bed reserved' },
  { key: 'bloodBankNotified', label: 'Blood bank notified' },
];

export const HospitalView: React.FC<HospitalViewProps> = ({
  activePreAlert,
  onToggleChecklist,
  onAcceptAlert,
  onDeclineAlert,
  onSwitchToDispatch,
}) => {
  if (!activePreAlert) {
    return (
      <div className="max-w-2xl mx-auto my-12 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 p-8 text-center space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center">
          <Ambulance className="w-7 h-7 text-cyan-400" />
        </div>
        <h2 className="text-lg font-bold text-white">No Incoming Pre-Alerts</h2>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          When a 108 dispatcher confirms a route and sends a pre-alert from the Dispatch Console,
          the incoming ambulance card and readiness checklist will appear here in real time.
        </p>
        <button
          type="button"
          onClick={onSwitchToDispatch}
          className="rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs px-5 py-2.5 transition cursor-pointer"
        >
          Go to Dispatch Console
        </button>
      </div>
    );
  }

  const { incident, vitalsHistory, checklist } = activePreAlert;
  const latestVitals = vitalsHistory[vitalsHistory.length - 1];

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      {/* DPDP Minimal-Data Policy Banner */}
      <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/25 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 text-xs text-emerald-200">
          <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-medium">
            Only data required for treatment is shared (DPDP Act 2023)
          </span>
        </div>
        <span className="font-mono text-[11px] text-emerald-300/80">
          Zero PII · Tokenized Case {incident.id}
        </span>
      </div>

      {/* Incoming Ambulance Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-2xl bg-slate-900/70 backdrop-blur-xl border border-white/10 p-5 shadow-xl space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 border border-rose-400/40 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
                  <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
                  Incoming 108 Unit
                </span>
                <span className="font-mono text-xs text-slate-400">
                  → {activePreAlert.hospitalName}
                </span>
              </div>
              <h2 className="text-xl font-bold text-white mt-2">
                {incident.emergencyType} · {incident.severity}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Pickup: {incident.locationName}
              </p>
            </div>

            <div className="text-right rounded-2xl bg-slate-950/80 border border-cyan-400/30 px-4 py-2.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                ETA Window
              </div>
              <div className="font-mono text-2xl font-bold text-cyan-300">
                {activePreAlert.etaMin}–{activePreAlert.etaMax} min
              </div>
            </div>
          </div>

          {/* Patient Minimal Clinical Summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-950/60 border border-white/10 p-3">
              <div className="text-[10px] uppercase text-slate-400">Age Band</div>
              <div className="font-mono text-sm font-bold text-white mt-0.5">
                {getAgeBand(incident.approxAge)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/60 border border-white/10 p-3">
              <div className="text-[10px] uppercase text-slate-400">Sex</div>
              <div className="font-mono text-sm font-bold text-white mt-0.5">
                {incident.sex === 'M' ? 'Male' : incident.sex === 'F' ? 'Female' : 'Other'}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/60 border border-white/10 p-3">
              <div className="text-[10px] uppercase text-slate-400">GCS / BP</div>
              <div className="font-mono text-sm font-bold text-emerald-300 mt-0.5">
                {latestVitals ? `${latestVitals.gcs}/15 · ${latestVitals.bpSys}/${latestVitals.bpDia}` : '—'}
              </div>
            </div>
          </div>

          {/* Vitals Sparkline */}
          <div className="rounded-xl bg-slate-950/60 border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <Activity className="w-4 h-4 text-rose-400" />
                Live Vitals Trend (HR &amp; SpO2)
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Streamed from Ambulance Crew tablet
              </p>
            </div>
            <VitalsSparkline history={vitalsHistory} />
          </div>

          {/* Accept / Decline */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onAcceptAlert}
              disabled={activePreAlert.status === 'accepted'}
              className="flex-1 min-w-[160px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-500/30 disabled:text-emerald-200 text-slate-950 font-bold text-sm py-3 px-4 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {activePreAlert.status === 'accepted'
                ? 'Pre-Alert Accepted'
                : 'Accept Incoming Patient'}
            </button>

            <button
              type="button"
              onClick={onDeclineAlert}
              className="flex-1 min-w-[160px] rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 font-bold text-sm py-3 px-4 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              Decline (At Capacity)
            </button>
          </div>
        </div>

        {/* Readiness Checklist */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-900/70 backdrop-blur-xl border border-white/10 p-5 shadow-xl flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">ER Readiness Checklist</h3>
              </div>
              <span className="font-mono text-xs text-cyan-300">
                {Object.values(checklist).filter(Boolean).length}/5 Complete
              </span>
            </div>

            <div className="space-y-2.5">
              {CHECKLIST_ITEMS.map((item) => {
                const checked = checklist[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onToggleChecklist(item.key)}
                    className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-3 text-xs font-medium transition cursor-pointer ${
                      checked
                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                        : 'bg-slate-950/60 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                        checked
                          ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                          : 'border-slate-600 bg-slate-900'
                      }`}
                    >
                      {checked && '✓'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-slate-950/70 border border-white/10 p-3 text-[11px] text-slate-400 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <span>
              Checklist updates sync immediately to the 108 Dispatch Console. Pressing
              Decline automatically re-matches the ambulance to the next highest-scoring
              capable hospital.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
