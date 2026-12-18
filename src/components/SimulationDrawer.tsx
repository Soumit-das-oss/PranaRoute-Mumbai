import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CloudRain, Clock, Hospital as HospitalIcon, WifiOff, X } from 'lucide-react';
import type { Hospital } from '../types';

interface SimulationDrawerProps {
  open: boolean;
  onClose: () => void;
  simTimeMinutes: number;
  onChangeSimTime: (mins: number) => void;
  monsoonMode: boolean;
  onToggleMonsoon: () => void;
  offlineMode: boolean;
  onToggleOffline: () => void;
  hospitals: Hospital[];
  onToggleHospitalFull: (hospitalId: string) => void;
}

export const SimulationDrawer: React.FC<SimulationDrawerProps> = ({
  open,
  onClose,
  simTimeMinutes,
  onChangeSimTime,
  monsoonMode,
  onToggleMonsoon,
  offlineMode,
  onToggleOffline,
  hospitals,
  onToggleHospitalFull,
}) => {
  const hour = Math.floor(simTimeMinutes / 60);
  const min = simTimeMinutes % 60;
  const formatted = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  const isPeak = (hour >= 8 && hour <= 11) || (hour >= 17 && hour <= 21);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative z-10 w-full max-w-sm bg-[#0E1424] border-l border-white/15 p-5 shadow-2xl flex flex-col gap-5 overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h2 className="text-base font-bold text-white">Simulation Controls</h2>
                <p className="text-xs text-slate-400">
                  Stress-test Mumbai traffic, monsoon &amp; capacity
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-1.5 text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Time of Day Slider */}
            <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Clock className="w-4 h-4 text-cyan-400" /> Time of Day
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      isPeak
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {isPeak ? 'Peak Traffic' : 'Moderate / Clear'}
                  </span>
                  <span className="font-mono text-sm font-bold text-cyan-300">{formatted}</span>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={1425}
                step={15}
                value={simTimeMinutes}
                onChange={(e) => onChangeSimTime(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span>00:00</span>
                <span>09:00 Peak</span>
                <span>18:30 Peak</span>
                <span>23:45</span>
              </div>
            </div>

            {/* Monsoon Mode Toggle */}
            <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-4 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <CloudRain className="w-4 h-4 text-rose-400" />
                  Monsoon Waterlogging Mode
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Activates red flood zones at Hindmata, Kurla LBS, and Andheri Subway;
                  detours routes with &ldquo;Waterlogging avoided&rdquo; badge.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleMonsoon}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
                  monsoonMode ? 'bg-rose-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                    monsoonMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Offline Mode Toggle */}
            <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-4 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <WifiOff className="w-4 h-4 text-amber-400" />
                  Offline / Tunnel Mode
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Simulates network loss: uses cached fallback routing and queues crew vitals.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleOffline}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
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

            {/* Toggle Hospital Goes Full */}
            <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <HospitalIcon className="w-4 h-4 text-cyan-400" />
                Simulate Hospital &ldquo;Goes Full&rdquo;
              </div>
              <p className="text-[11px] text-slate-400">
                Toggle any facility to 0 ICU capacity to trigger instant re-matching.
              </p>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {hospitals.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => onToggleHospitalFull(h.id)}
                    className={`w-full flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition cursor-pointer ${
                      h.isFullOverride
                        ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                        : 'bg-slate-950/60 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <span className="truncate">{h.shortName}</span>
                    <span className="font-mono text-[10px] font-semibold shrink-0 ml-2">
                      {h.isFullOverride ? 'FULL (0 ICU)' : `${h.icuBedsFree} ICU free`}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
