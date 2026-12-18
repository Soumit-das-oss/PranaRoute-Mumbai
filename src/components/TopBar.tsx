import React, { useEffect, useState } from 'react';
import {
  Activity,
  Ambulance,
  Building2,
  Database,
  Radio,
  Settings,
  Smartphone,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { RoleTab } from '../types';

interface TopBarProps {
  activeTab: RoleTab;
  onTabChange: (tab: RoleTab) => void;
  offlineMode: boolean;
  onOpenSimulation: () => void;
  simTimeMinutes: number;
  monsoonMode: boolean;
  pendingAlertCount: number;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onTabChange,
  offlineMode,
  onOpenSimulation,
  simTimeMinutes,
  monsoonMode,
  pendingAlertCount,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const istTime = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const simHour = Math.floor(simTimeMinutes / 60);
  const simMin = simTimeMinutes % 60;
  const simTimeFormatted = `${String(simHour).padStart(2, '0')}:${String(simMin).padStart(2, '0')}`;

  const tabs: { id: RoleTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'dispatch', label: 'Dispatch Console', icon: <Radio className="w-3.5 h-3.5" /> },
    { id: 'crew', label: 'Ambulance Crew', icon: <Smartphone className="w-3.5 h-3.5" /> },
    {
      id: 'hospital',
      label: 'Hospital Pre-Alert',
      icon: <Building2 className="w-3.5 h-3.5" />,
      badge: pendingAlertCount > 0 ? pendingAlertCount : undefined,
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0F19]/85 backdrop-blur-xl">
      <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-rose-500/20 border border-cyan-400/30 shadow-lg shadow-cyan-500/10">
            <Ambulance className="w-5 h-5 text-cyan-400" />
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold tracking-tight text-white">
                PranaRoute <span className="text-cyan-400">Mumbai</span>
              </h1>
              <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                <Activity className="w-2.5 h-2.5" /> 108 Golden-Hour Grid
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Real-time Emergency Routing &amp; Hospital Pre-Alert Prototype
            </p>
          </div>
        </div>

        {/* Role Switcher */}
        <nav
          aria-label="Role View Switcher"
          className="flex items-center rounded-xl bg-slate-900/80 p-1 border border-white/10"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
                {tab.badge !== undefined && (
                  <span className="ml-0.5 inline-flex items-center justify-center rounded-full bg-rose-500 text-white text-[10px] font-mono font-bold px-1.5 min-w-[18px] h-[18px]">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Status & Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Simulated Clock + Live Clock */}
          <div className="hidden xl:flex items-center gap-2 rounded-xl bg-slate-900/70 border border-white/10 px-2.5 py-1.5 text-xs">
            <span className="text-slate-400">Sim:</span>
            <span className="font-mono font-semibold text-cyan-300">{simTimeFormatted}</span>
            <span className="text-white/15">|</span>
            <span className="text-slate-400">IST:</span>
            <span className="font-mono text-slate-200">{istTime}</span>
          </div>

          {monsoonMode && (
            <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 text-[11px] font-medium text-rose-300">
              Monsoon Active
            </span>
          )}

          {/* Connectivity */}
          <div
            className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium border ${
              offlineMode
                ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
            }`}
          >
            {offlineMode ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{offlineMode ? 'Offline Cache' : 'Connected'}</span>
          </div>

          {/* DATA: Simulated badge with tooltip */}
          <div
            className="relative"
            onMouseEnter={() => setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}
          >
            <button
              type="button"
              onClick={() => setShowTooltip((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl bg-amber-500/10 border border-amber-400/30 px-2.5 py-1.5 text-[11px] font-mono font-semibold text-amber-300 hover:bg-amber-500/20 transition cursor-pointer"
            >
              <Database className="w-3 h-3" />
              <span>DATA: Simulated</span>
            </button>

            {showTooltip && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-white/15 p-3.5 shadow-2xl text-left z-50">
                <p className="text-xs font-semibold text-white mb-1.5">Real vs Simulated Feeds</p>
                <div className="space-y-1.5 text-[11px] text-slate-300 leading-relaxed">
                  <p>
                    <span className="text-emerald-400 font-semibold">Real:</span> OpenStreetMap
                    Mumbai road network (CartoDB tiles) &amp; live OSRM driving polylines.
                  </p>
                  <p>
                    <span className="text-amber-400 font-semibold">Simulated:</span> Hospital ICU
                    beds, specialist rosters, patient vitals, traffic multipliers &amp; monsoon
                    waterlogging zones.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Simulation Gear */}
          <button
            onClick={onOpenSimulation}
            title="Open Simulation Controls"
            className="flex items-center gap-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition cursor-pointer"
          >
            <Settings className="w-4 h-4 text-cyan-400" />
            <span className="hidden md:inline">Simulation</span>
          </button>
        </div>
      </div>
    </header>
  );
};
