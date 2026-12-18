import React from 'react';
import { Building2, Globe2, HeartPulse, Layers, Network, ShieldCheck } from 'lucide-react';

interface FooterProps {
  onOpenArchitecture: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenArchitecture }) => {
  const sdgs = [
    { code: 'SDG 3', label: 'Good Health', icon: <HeartPulse className="w-3 h-3 text-emerald-400" /> },
    { code: 'SDG 9', label: 'Resilient Infra', icon: <Layers className="w-3 h-3 text-amber-400" /> },
    { code: 'SDG 11', label: 'Sustainable Cities', icon: <Building2 className="w-3 h-3 text-cyan-400" /> },
    { code: 'SDG 17', label: 'Partnerships', icon: <Globe2 className="w-3 h-3 text-indigo-400" /> },
  ];

  return (
    <footer className="border-t border-white/10 bg-[#0B0F19]/90 backdrop-blur-xl mt-4">
      <div className="max-w-[1600px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>
            Decision support for trained crews and dispatchers. It must never delay an
            ambulance or override clinical judgement.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* SDG Strip */}
          <div className="flex flex-wrap items-center gap-1.5">
            {sdgs.map((s) => (
              <span
                key={s.code}
                title={s.label}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 border border-white/10 px-2 py-1 font-mono text-[10px] text-slate-300"
              >
                {s.icon}
                <span>{s.code}</span>
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenArchitecture}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/30 px-3 py-1 text-xs font-medium text-cyan-300 transition cursor-pointer"
          >
            <Network className="w-3.5 h-3.5" />
            Architecture
          </button>
        </div>
      </div>
    </footer>
  );
};
