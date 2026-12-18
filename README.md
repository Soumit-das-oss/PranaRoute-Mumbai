# PranaRoute Mumbai

A golden-hour ambulance routing and hospital pre-alert front-end prototype for Mumbai. Built as decision support for trained 108 crews and dispatchers — it never delays an ambulance or overrides clinical judgement.

## Quick Start

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
```

## Project Structure

- `src/types/index.ts` — Domain models for hospitals, incidents, vitals, pre-alerts, and audit events
- `src/data/hospitals.ts` — 14 simulated Mumbai hospitals with coordinates, capabilities, and feed types
- `src/data/mumbaiLocations.ts` — Mumbai presets (Ghatkopar, Kurla, Andheri, Dadar, Thane, Vashi), monsoon flood zones, and seeded 18:30 STEMI scenario
- `src/lib/eta.ts` — OSRM route fetching with straight-line fallback, Mumbai corridor traffic multipliers, and monsoon waterlogging detour logic
- `src/lib/matching.ts` — Pure hospital matching engine (`matchHospitals`) with clinical capability hard filters, resource/ETA/confidence scoring, and nearest-hospital comparison
- `src/components/` — Role views (`DispatchView`, `CrewView`, `HospitalView`), `MumbaiMap`, `GoldenHourRing`, `SimulationDrawer`, `AuditLogPanel`, `ArchitectureModal`, `TopBar`, and `Footer`

## Real vs. Simulated Data

| Component | Source | Status |
| :--- | :--- | :--- |
| Mumbai street map & tiles | OpenStreetMap + CartoDB Dark Matter | **Real** |
| Driving route polylines | Public OSRM Demo API (`router.project-osrm.org`), with distance-based fallback | **Real** (with offline fallback) |
| Hospital ICU beds, ventilators, blood stock & specialist rosters | Local TypeScript dataset (`src/data/hospitals.ts`) + 12s `setInterval` updates | **Simulated** |
| Corridor traffic multipliers (WEH, EEH, LBS, JVLR, Sion-Panvel) | Time-of-day model in `src/lib/eta.ts` | **Simulated** |
| Monsoon waterlogging zones (Hindmata, Kurla LBS, Andheri Subway) | Static coordinates in `src/data/mumbaiLocations.ts` | **Simulated** |
| Patient vitals & ER readiness checklist | In-memory React state & offline queue | **Simulated** |
