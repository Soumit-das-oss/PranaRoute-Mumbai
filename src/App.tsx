import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { ArchitectureModal } from './components/ArchitectureModal';
import { AuditLogPanel } from './components/AuditLogPanel';
import { CrewView } from './components/CrewView';
import { DispatchView } from './components/DispatchView';
import { Footer } from './components/Footer';
import { HospitalView } from './components/HospitalView';
import { SimulationDrawer } from './components/SimulationDrawer';
import { TopBar } from './components/TopBar';
import { INITIAL_HOSPITALS } from './data/hospitals';
import { INITIAL_AMBULANCE_POS, INITIAL_DEMO_INCIDENT } from './data/mumbaiLocations';
import { fetchOsrmRoute } from './lib/eta';
import { matchHospitals } from './lib/matching';
import type {
  AuditEvent,
  Hospital,
  HospitalMatch,
  Incident,
  PatientVitals,
  PreAlert,
  PreAlertChecklist,
  RoleTab,
  RouteResult,
} from './types';

interface ToastState {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning';
}

const INITIAL_VITALS: PatientVitals[] = [
  { hr: 112, bpSys: 96, bpDia: 62, spo2: 93, gcs: 14, timestamp: Date.now() - 180000 },
  { hr: 118, bpSys: 92, bpDia: 60, spo2: 92, gcs: 14, timestamp: Date.now() - 60000 },
];

export function App() {
  const [activeTab, setActiveTab] = useState<RoleTab>('dispatch');
  const [hospitals, setHospitals] = useState<Hospital[]>(INITIAL_HOSPITALS);
  const [incident, setIncident] = useState<Incident>(INITIAL_DEMO_INCIDENT);
  const [ambulancePos] = useState<[number, number]>(INITIAL_AMBULANCE_POS);

  // Simulation controls — seeded at 18:30 (1110 min) peak traffic
  const [simTimeMinutes, setSimTimeMinutes] = useState<number>(1110);
  const [monsoonMode, setMonsoonMode] = useState<boolean>(false);
  const [offlineMode, setOfflineMode] = useState<boolean>(false);
  const [simDrawerOpen, setSimDrawerOpen] = useState<boolean>(false);
  const [archModalOpen, setArchModalOpen] = useState<boolean>(false);

  const [declinedHospitalIds, setDeclinedHospitalIds] = useState<string[]>([]);
  const [selectedHospitalId, setSelectedHospitalId] = useState<string | null>(null);
  const [routesByHospitalId, setRoutesByHospitalId] = useState<Record<string, RouteResult>>({});

  const [vitalsHistory, setVitalsHistory] = useState<PatientVitals[]>(INITIAL_VITALS);
  const [queuedVitals, setQueuedVitals] = useState<PatientVitals[]>([]);
  const [activePreAlert, setActivePreAlert] = useState<PreAlert | null>(null);

  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([
    {
      id: 'ev-init',
      timestamp: Date.now(),
      type: 'alert_sent',
      message: '108 Dispatch initialized — STEMI case seeded at Ghatkopar (18:30 peak)',
      detail: 'Rajawadi lacks Cath Lab; matching capable tertiary centres',
    },
  ]);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'info') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: String(Date.now()), message, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4500);
  }, []);

  const addAudit = useCallback(
    (type: AuditEvent['type'], message: string, detail?: string) => {
      setAuditEvents((prev) => [
        {
          id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: Date.now(),
          type,
          message,
          detail,
        },
        ...prev,
      ]);
    },
    []
  );

  // Live hospital feed simulation every 12 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      setHospitals((prev) =>
        prev.map((h) => {
          if (h.feedType === 'none' || h.isFullOverride) return h;
          // Subtle realistic bed fluctuations
          const delta = Math.random() < 0.35 ? (Math.random() < 0.5 ? -1 : 1) : 0;
          const nextIcu = Math.max(1, Math.min(h.icuBedsTotal, h.icuBedsFree + delta));
          const ventDelta = Math.random() < 0.25 ? (Math.random() < 0.5 ? -1 : 1) : 0;
          const nextVent = Math.max(0, Math.min(nextIcu, h.ventilatorsFree + ventDelta));

          return {
            ...h,
            icuBedsFree: nextIcu,
            ventilatorsFree: nextVent,
            lastUpdated: h.feedType === 'live' ? Date.now() : h.lastUpdated,
          };
        })
      );
    }, 12000);
    return () => window.clearInterval(id);
  }, []);

  // Pure matching output
  const matchingOutput = useMemo(
    () =>
      matchHospitals({
        hospitals,
        incident,
        timeOfDayMinutes: simTimeMinutes,
        monsoonMode,
        declinedHospitalIds,
      }),
    [hospitals, incident, simTimeMinutes, monsoonMode, declinedHospitalIds]
  );

  const top3 = useMemo(() => matchingOutput.ranked.slice(0, 3), [matchingOutput.ranked]);

  // Ensure selectedHospitalId stays valid
  useEffect(() => {
    if (top3.length === 0) {
      setSelectedHospitalId(null);
      return;
    }
    if (!selectedHospitalId || !top3.some((m) => m.hospital.id === selectedHospitalId)) {
      setSelectedHospitalId(top3[0].hospital.id);
    }
  }, [top3, selectedHospitalId]);

  const activeMatch = useMemo(
    () => top3.find((m) => m.hospital.id === selectedHospitalId) ?? top3[0] ?? null,
    [top3, selectedHospitalId]
  );

  // Fetch OSRM routes (with fallback) for top 3 hospitals
  useEffect(() => {
    let cancelled = false;
    const from: [number, number] = [incident.lat, incident.lng];

    async function loadRoutes() {
      const results = await Promise.all(
        top3.map(async (m) => {
          const route = await fetchOsrmRoute(from, [m.hospital.lat, m.hospital.lng], {
            monsoonMode,
            offlineMode,
          });
          return [m.hospital.id, route] as const;
        })
      );
      if (cancelled) return;
      const map: Record<string, RouteResult> = {};
      for (const [id, route] of results) {
        map[id] = route;
      }
      setRoutesByHospitalId(map);
    }

    if (top3.length > 0) {
      loadRoutes();
    }

    return () => {
      cancelled = true;
    };
  }, [incident.lat, incident.lng, top3, monsoonMode, offlineMode]);

  // Flush queued vitals when coming back online
  useEffect(() => {
    if (!offlineMode && queuedVitals.length > 0) {
      const count = queuedVitals.length;
      setVitalsHistory((prev) => [...prev, ...queuedVitals]);
      setActivePreAlert((prev) =>
        prev ? { ...prev, vitalsHistory: [...prev.vitalsHistory, ...queuedVitals] } : null
      );
      setQueuedVitals([]);
      addAudit('vitals_synced', `Synced ${count} queued vitals update(s) after reconnect`);
      showToast(`Reconnected: synced ${count} queued vitals update(s)`, 'success');
    }
  }, [offlineMode, queuedVitals, addAudit, showToast]);

  const handleUpdateIncident = (patch: Partial<Incident>) => {
    setIncident((prev) => ({ ...prev, ...patch }));
    setDeclinedHospitalIds([]);
  };

  const handleSendPreAlert = (match: HospitalMatch) => {
    const newAlert: PreAlert = {
      id: `PA-${Date.now().toString().slice(-4)}`,
      hospitalId: match.hospital.id,
      hospitalName: match.hospital.shortName,
      incident,
      etaMin: match.etaMin,
      etaMax: match.etaMax,
      status: 'pending',
      checklist: {
        traumaTeamAlerted: false,
        cathLabReady: false,
        ctScannerFree: false,
        icuBedReserved: false,
        bloodBankNotified: false,
      },
      sentAt: Date.now(),
      vitalsHistory,
    };
    setActivePreAlert(newAlert);
    setSelectedHospitalId(match.hospital.id);
    addAudit(
      'alert_sent',
      `Pre-alert sent to ${match.hospital.shortName}`,
      `ETA ${match.etaMin}–${match.etaMax} min · Score ${match.score}/100`
    );
    showToast(`Pre-alert transmitted to ${match.hospital.shortName}`, 'success');
  };

  const triggerReroute = useCallback(
    (declinedId: string, reasonLabel: string) => {
      const declinedHosp = hospitals.find((h) => h.id === declinedId);
      const prevEta = activeMatch?.etaMin ?? 14;
      const nextDeclined = [...declinedHospitalIds, declinedId];
      setDeclinedHospitalIds(nextDeclined);

      const nextOutput = matchHospitals({
        hospitals,
        incident,
        timeOfDayMinutes: simTimeMinutes,
        monsoonMode,
        declinedHospitalIds: nextDeclined,
      });

      const nextBest = nextOutput.ranked[0] ?? null;

      if (declinedHosp) {
        addAudit('declined', `${declinedHosp.shortName} ${reasonLabel}`);
      }

      if (nextBest) {
        const deltaMin = Math.max(1, nextBest.etaMin - prevEta);
        setSelectedHospitalId(nextBest.hospital.id);
        setActivePreAlert({
          id: `PA-${Date.now().toString().slice(-4)}`,
          hospitalId: nextBest.hospital.id,
          hospitalName: nextBest.hospital.shortName,
          incident,
          etaMin: nextBest.etaMin,
          etaMax: nextBest.etaMax,
          status: 'pending',
          checklist: {
            traumaTeamAlerted: false,
            cathLabReady: false,
            ctScannerFree: false,
            icuBedReserved: false,
            bloodBankNotified: false,
          },
          sentAt: Date.now(),
          vitalsHistory,
        });
        addAudit(
          'rerouted',
          `Rerouted to ${nextBest.hospital.shortName}`,
          `+${deltaMin} min · Score ${nextBest.score}/100`
        );
        showToast(`Rerouted to ${nextBest.hospital.shortName}, +${deltaMin} min`, 'warning');
      } else {
        setActivePreAlert(null);
        showToast('No alternative capable hospitals available', 'warning');
      }
    },
    [
      hospitals,
      activeMatch,
      declinedHospitalIds,
      incident,
      simTimeMinutes,
      monsoonMode,
      vitalsHistory,
      addAudit,
      showToast,
    ]
  );

  const handleToggleChecklist = (key: keyof PreAlertChecklist) => {
    setActivePreAlert((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        checklist: {
          ...prev.checklist,
          [key]: !prev.checklist[key],
        },
      };
    });
  };

  const handleAcceptAlert = () => {
    if (!activePreAlert) return;
    setActivePreAlert((prev) => (prev ? { ...prev, status: 'accepted' } : null));
    addAudit('accepted', `${activePreAlert.hospitalName} accepted incoming 108 patient`);
    showToast(`${activePreAlert.hospitalName} confirmed ER readiness`, 'success');
  };

  const handleDeclineAlert = () => {
    if (!activePreAlert) return;
    triggerReroute(activePreAlert.hospitalId, 'declined (at capacity)');
  };

  const handleCrewReroute = () => {
    if (!activeMatch) return;
    triggerReroute(activeMatch.hospital.id, 'flagged unavailable by crew');
  };

  const handleSubmitVitals = (vitals: PatientVitals) => {
    if (offlineMode) {
      setQueuedVitals((prev) => [...prev, vitals]);
      addAudit('offline_queued', 'Vitals update queued in offline cache');
      showToast('Offline: vitals queued for sync on reconnect', 'warning');
      return;
    }
    setVitalsHistory((prev) => [...prev, vitals]);
    setActivePreAlert((prev) =>
      prev ? { ...prev, vitalsHistory: [...prev.vitalsHistory, vitals] } : null
    );
    addAudit('vitals_synced', `Vitals updated (HR ${vitals.hr}, SpO2 ${vitals.spo2}%)`);
    showToast('Patient vitals transmitted to hospital', 'success');
  };

  const handleToggleHospitalFull = (hospitalId: string) => {
    const target = hospitals.find((h) => h.id === hospitalId);
    const willBeFull = !target?.isFullOverride;

    setHospitals((prev) =>
      prev.map((h) => (h.id === hospitalId ? { ...h, isFullOverride: willBeFull } : h))
    );

    if (target) {
      addAudit(
        'hospital_full',
        `${target.shortName} marked ${willBeFull ? 'FULL (0 ICU)' : 'available'}`
      );
      if (willBeFull && activeMatch?.hospital.id === hospitalId) {
        triggerReroute(hospitalId, 'went full');
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F19] text-slate-100">
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        offlineMode={offlineMode}
        onOpenSimulation={() => setSimDrawerOpen(true)}
        simTimeMinutes={simTimeMinutes}
        monsoonMode={monsoonMode}
        pendingAlertCount={activePreAlert && activePreAlert.status === 'pending' ? 1 : 0}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="fixed top-16 right-4 z-50 max-w-sm rounded-2xl border backdrop-blur-xl px-4 py-3 shadow-2xl flex items-center gap-2.5 text-xs font-semibold"
            style={{
              backgroundColor:
                toast.tone === 'warning'
                  ? 'rgba(245, 158, 11, 0.18)'
                  : toast.tone === 'success'
                  ? 'rgba(34, 197, 94, 0.18)'
                  : 'rgba(6, 182, 212, 0.18)',
              borderColor:
                toast.tone === 'warning'
                  ? 'rgba(245, 158, 11, 0.45)'
                  : toast.tone === 'success'
                  ? 'rgba(34, 197, 94, 0.45)'
                  : 'rgba(6, 182, 212, 0.45)',
            }}
          >
            {toast.tone === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            ) : toast.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-cyan-400 shrink-0" />
            )}
            <span className="text-white">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 py-4 space-y-4">
        {activeTab === 'dispatch' && (
          <DispatchView
            incident={incident}
            onUpdateIncident={handleUpdateIncident}
            ambulancePos={ambulancePos}
            matchingOutput={matchingOutput}
            selectedHospitalId={selectedHospitalId}
            onSelectHospital={setSelectedHospitalId}
            routesByHospitalId={routesByHospitalId}
            monsoonMode={monsoonMode}
            activePreAlert={activePreAlert}
            onSendPreAlert={handleSendPreAlert}
            onResetDeclined={() => {
              setDeclinedHospitalIds([]);
              setHospitals((prev) => prev.map((h) => ({ ...h, isFullOverride: false })));
            }}
          />
        )}

        {activeTab === 'crew' && (
          <CrewView
            incident={incident}
            activeMatch={activeMatch}
            activePreAlert={activePreAlert}
            offlineMode={offlineMode}
            onToggleOffline={() => setOfflineMode((v) => !v)}
            queuedVitalsCount={queuedVitals.length}
            latestVitals={vitalsHistory[vitalsHistory.length - 1]}
            onSubmitVitals={handleSubmitVitals}
            onReroute={handleCrewReroute}
          />
        )}

        {activeTab === 'hospital' && (
          <HospitalView
            activePreAlert={activePreAlert}
            onToggleChecklist={handleToggleChecklist}
            onAcceptAlert={handleAcceptAlert}
            onDeclineAlert={handleDeclineAlert}
            onSwitchToDispatch={() => setActiveTab('dispatch')}
          />
        )}

        {/* Collapsible Audit Log */}
        <AuditLogPanel events={auditEvents} />
      </main>

      <Footer onOpenArchitecture={() => setArchModalOpen(true)} />

      <SimulationDrawer
        open={simDrawerOpen}
        onClose={() => setSimDrawerOpen(false)}
        simTimeMinutes={simTimeMinutes}
        onChangeSimTime={setSimTimeMinutes}
        monsoonMode={monsoonMode}
        onToggleMonsoon={() => setMonsoonMode((v) => !v)}
        offlineMode={offlineMode}
        onToggleOffline={() => setOfflineMode((v) => !v)}
        hospitals={hospitals}
        onToggleHospitalFull={handleToggleHospitalFull}
      />

      <ArchitectureModal
        open={archModalOpen}
        onClose={() => setArchModalOpen(false)}
      />
    </div>
  );
}

export default App;
