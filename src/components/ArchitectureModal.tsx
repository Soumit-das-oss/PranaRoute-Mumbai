import React from 'react';
import { ArrowRight, Building2, Cpu, Database, PhoneCall, Route, Smartphone, X } from 'lucide-react';

interface ArchitectureModalProps {
  open: boolean;
  onClose: () => void;
}

export const ArchitectureModal: React.FC<ArchitectureModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
      />
      <div className="relative z-10 w-full max-w-3xl rounded-3xl bg-[#0E1424] border border-white/15 p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="text-lg font-bold text-white">PranaRoute System Architecture</h2>
            <p className="text-xs text-slate-400">
              End-to-end data flow from 108 dispatch intake to hospital ER pre-alert
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Inputs Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-slate-900/80 border border-emerald-400/25 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <Database className="w-4 h-4" />
              Hospital Telemetry Feed
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              ICU beds, ventilators, blood stock, specialists &amp; Cath/CT status (Live / Stale).
            </p>
          </div>
          <div className="rounded-2xl bg-slate-900/80 border border-amber-400/25 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Database className="w-4 h-4" />
              Historical Fallback
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Typical capacity with confidence penalty &amp; call-to-confirm prompt when live feed is absent.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-900/80 border border-cyan-400/25 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <Route className="w-4 h-4" />
              OSRM + Mumbai ETA Model
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Public OSRM road polylines + corridor traffic (WEH/EEH/LBS/JVLR) &amp; monsoon flood detours.
            </p>
          </div>
        </div>

        {/* Core Pipeline */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 rounded-2xl bg-slate-950/70 border border-white/10 p-4">
          <div className="flex-1 rounded-xl bg-rose-500/15 border border-rose-400/30 p-3 text-center w-full">
            <PhoneCall className="w-5 h-5 text-rose-400 mx-auto mb-1" />
            <div className="text-xs font-bold text-white">108 Emergency Call</div>
            <div className="text-[10px] text-slate-400">Location, Type, Severity, Age/Sex</div>
          </div>

          <ArrowRight className="w-5 h-5 text-cyan-400 rotate-90 md:rotate-0 shrink-0" />

          <div className="flex-1 rounded-xl bg-cyan-500/15 border border-cyan-400/40 p-3 text-center w-full">
            <Cpu className="w-5 h-5 text-cyan-400 mx-auto mb-1" />
            <div className="text-xs font-bold text-white">Matching Engine</div>
            <div className="text-[10px] text-slate-400">
              Capability Hard Filter + Weighted Score (0–100)
            </div>
          </div>

          <ArrowRight className="w-5 h-5 text-cyan-400 rotate-90 md:rotate-0 shrink-0" />

          <div className="flex-1 space-y-2 w-full">
            <div className="rounded-xl bg-slate-900 border border-white/15 p-2.5 flex items-center gap-2.5">
              <Smartphone className="w-4 h-4 text-cyan-400 shrink-0" />
              <div className="text-left">
                <div className="text-xs font-bold text-white">Crew App</div>
                <div className="text-[10px] text-slate-400">ETA, Vitals, Offline Queue</div>
              </div>
            </div>
            <div className="rounded-xl bg-slate-900 border border-white/15 p-2.5 flex items-center gap-2.5">
              <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="text-left">
                <div className="text-xs font-bold text-white">Hospital Dashboard</div>
                <div className="text-[10px] text-slate-400">DPDP Pre-Alert, Checklist, Accept/Decline</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
