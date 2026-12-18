import React, { useState } from 'react';
import { ChevronDown, ChevronUp, History } from 'lucide-react';
import type { AuditEvent } from '../types';

interface AuditLogPanelProps {
  events: AuditEvent[];
}

export const AuditLogPanel: React.FC<AuditLogPanelProps> = ({ events }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-200 hover:bg-white/5 transition cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-cyan-400" />
          <span>System Audit Log</span>
          <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-300">
            {events.length} events
          </span>
        </div>
        {open ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
      </button>

      {open && (
        <div className="border-t border-white/10 max-h-52 overflow-y-auto divide-y divide-white/5">
          {events.map((ev) => {
            const badgeColor =
              ev.type === 'declined' || ev.type === 'hospital_full'
                ? 'text-rose-300 bg-rose-500/15 border-rose-400/30'
                : ev.type === 'rerouted' || ev.type === 'offline_queued'
                ? 'text-amber-300 bg-amber-500/15 border-amber-400/30'
                : ev.type === 'accepted'
                ? 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30'
                : 'text-cyan-300 bg-cyan-500/15 border-cyan-400/30';

            return (
              <div
                key={ev.id}
                className="px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] uppercase shrink-0 ${badgeColor}`}
                  >
                    {ev.type.replace('_', ' ')}
                  </span>
                  <span className="text-slate-200 truncate">{ev.message}</span>
                  {ev.detail && (
                    <span className="text-slate-400 text-[11px] hidden sm:inline">
                      · {ev.detail}
                    </span>
                  )}
                </div>
                <span className="font-mono text-[10px] text-slate-500 shrink-0">
                  {new Date(ev.timestamp).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: false,
                  })}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
