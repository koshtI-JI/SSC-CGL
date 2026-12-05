# PATH TO CGL — System Architecture Documentation

## 1. High-Level Architecture
Path to CGL is an offline-first React 19 + TypeScript + Vite 8 Progressive Web Application (PWA) built for private 5-student SSC CGL cohorts (Tier-I, Tier-II, DEST, and Computer Knowledge).

```
Browser SPA (React 19 + Hash/Base-Path Router)
 ├── Auth Layer (AuthGateway + passwordHash.ts PBKDF2-SHA256 / legacy SHA-256)
 ├── Context Layer
 │    ├── ConfigContext (scoringConfig, platformConfig)
 │    ├── LiveDataContext (useLiveDataSync -> Firestore + LocalFallback + IndexedDB)
 │    └── EditorContext (Admin Dev Studio GitHub code editor state)
 ├── Exam & Learning Engines
 │    ├── TcsIonTestEngine (Tier-I / Tier-II / Sectional / Smart Topic / Adaptive / Revision)
 │    ├── DestComputerSimulator (15m 2000-keystroke DEST + 20Q Computer CBT + destHistoryStore)
 │    ├── StudentDashboard (Analytics, Revision Vault 2.0, Badges, Leaderboard, Coach)
 │    └── AdminControlCenter (VIP CRUD, Q-Bank, PDF Ingest, Proctoring, Remote Control)
 ├── Data & Resilience Layer
 │    ├── firestoreService.ts (Cloud-first writes + Local-first fallback + syncReplayPlanner)
 │    ├── localFallbackStore.ts (localStorage + IndexedDB mirroring + durable sync queue)
 │    ├── indexedDbStore.ts (Offline mock packs, drafts, DB & queue mirrors)
 │    └── aiClient.ts (Multi-provider LLM mentor, deterministic Post-Mortem, static GK isolation)
 └── PWA & Remote Control Layer
      ├── src/sw.ts (Workbox injectManifest custom SW; NetworkOnly app-control.json)
      ├── useRemoteControl.ts (ACTIVE / MAINTENANCE / DISABLED fail-safe polling & lock)
      └── usePwaController.ts (Safe auto-update deferred during active exam/DEST/unsaved edits)
```

## 2. Routing & Subpath Deployment
- Supports both root (`/`) and GitHub Pages subpath (`/SSC-CGL/`) deployments via `src/utils/appRoutes.ts`.
- Routes:
  - `/` (`#/`) — Student Sign-In & Student Dashboard
  - `/om` (`#/om`) — Super Admin Control Gateway & Control Center
  - `/dest-simulator` (`#/dest-simulator`) — DEST Typing & Computer Knowledge Simulator

## 3. Data Persistence & Synchronization Model
1. **Primary Cloud Store**: Firebase Firestore (`ai-studio-b4ce5a3e-d757-414c-a8c3-2f1ce12c647c`).
2. **Local-First Fallback & Mirror**: Every critical mutation updates `getcgl_local_db_v1` in `localStorage` and mirrors asynchronously to IndexedDB. Failed transient/quota/offline writes enqueue into `pendingSyncOps` (never silently truncated).
3. **Rule-Compliant Replay (`syncReplayPlanner.ts`)**: On reconnect or manual retry, `syncPendingLocalOpsToCloud()` checks `getDoc(ref)` before writing so existing documents use `updateDoc` (preserving immutable `createdAt`) and newly created offline resolved tickets/reports run `create('open') -> update('resolved')`.
4. **Skill-Test Local History (`destHistoryStore.ts`)**: Stores per-student DEST Typing & Computer Knowledge scores under `getcgl_dest_history_v1_${uid}` without writing synthetic attempts against Firestore's `exists(/tests/{testId})` constraint.

## 4. Security Architecture
- **Password Hashing (`passwordHash.ts`)**: New passwords use salted Web Crypto PBKDF2-HMAC-SHA256 (`100,000` iterations, `98`-char encoded format `pbkdf2_v1$<salt>$<iter>$<hex>`). Legacy 64-hex SHA-256 credentials verify cleanly via constant-time comparison.
- **Admin Setup Fail-Closed**: `/#/om` requires an authoritative cloud response (`reachable: true && !initialized`) before enabling First-Time Setup.
- **Session Isolation**: `useLiveDataSync` clears all 16 session-scoped state slices upon logout or unauthenticated state.
- **Staged Auth Rules**: `DRAFT_firestore.rules` defines full `request.auth` + `role == 'admin'` RBAC rules (including student unpublished practice test support) ready for deployment once Firebase Authentication is enabled in the owner's Firebase project.
