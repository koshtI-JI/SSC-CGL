# Path to CGL — Remote Shutdown & Intelligent PWA Update Test Report

**Development Branch**: `repair/path-to-cgl`
**Test Environment**: Local Node/Vitest + TypeScript + Vite production builds + Headless Chromium (`playwright-cli`)
**Production Impact**: Zero (GitHub Pages remains unpublished; zero writes to production Firestore or live `firestore.rules`)

---

## 1. Automated Unit & Regression Test Suite (`npm test`)

- **Total Test Files**: `33` (`33 passed`)
- **Total Tests**: `184` (`184 passed`, `0 failed`)

### New & Expanded PWA / Remote Control Test Suites

| Test File | Coverage | Status |
| --- | --- | --- |
| `src/utils/appVersion.test.ts` | Build metadata constants (`APP_VERSION`, `APP_CACHE_VERSION`, `APP_RELEASE_MODE`) and semver comparison / minimum-version checks (`isVersionBelowMinimum`). | PASS |
| `src/utils/remoteControl.test.ts` | Strict JSON parsing, malformed-payload rejection, text sanitization, `no-store` cache-busted fetch + timeout handling, offline persistence keeping `MAINTENANCE`/`DISABLED` locked, recovery on authoritative `ACTIVE`, optional `strictOnlineLease`, and authorization guards rejecting students & frontend-only Admin writes. | PASS |
| `src/utils/cacheCleanup.test.ts` | Scoped cache selection deleting obsolete `path-to-cgl-precache-*` / `path-to-cgl-runtime-*` and scope-matched legacy `workbox-precache-*` while preserving active cache, `google-fonts-cache`, `gstatic-fonts-cache`, and unrelated same-origin apps. | PASS |
| `src/utils/pwaUpdateGuard.test.ts` | All 5 protected-session flags (`activeExamOpen`, `isDestActive`, `hasUnsavedQuestionEdit`, `hasUnsavedCodeEdit`, `hasCriticalLocalWritePending`), safe auto-apply deferral, and 60-second `sessionStorage` anti-reload-loop cooldown guard. | PASS |

---

## 2. Type Check & Multi-Target Production Builds

| Check / Build Target | Command | Outcome & Key Metrics |
| --- | --- | --- |
| TypeScript strict check | `npm run lint` (`tsc --noEmit`) | **0 errors** |
| Standard root build | `npm run build` (`BASE_PATH=/`) | `index`: `379.93 kB` (`99.04 kB` gzip); `StudentDashboard`: `334.84 kB` (`62.96 kB` gzip — `0` bytes added); lazy `AdminAppControlPanel`: `23.37 kB` (`4.48 kB` gzip); `sw.js`: `45.64 kB` (`14.00 kB` gzip); precache: `40 entries (3994.12 KiB)` |
| GitHub Pages scoped build | `BASE_PATH=/SSC-CGL/ npm run build` | `index`: `380.00 kB` (`99.07 kB` gzip); precache: `40 entries (3994.30 KiB)`; `manifest.webmanifest` scope/start_url/id: `/SSC-CGL/` |
| Maintenance-only build | `npm run build:maintenance` (`dist-maintenance/`) | `index`: `34.95 kB` (`9.90 kB` gzip); `sw.js`: `45.65 kB`; precache: `19 entries (605.98 KiB)`; zero student/exam/Firebase/question-bank chunks; manifest scope/start_url/id: `/SSC-CGL/` |

---

## 3. Real Chromium Browser E2E Verification (`playwright-cli`)

### Round 1 — Dev Server Remote Control & Admin `App & PWA` Panel (`http://localhost:3000/`)
- **Admin `App & PWA` Panel (`/#/om`)**: Verified desktop (`1440x900`, `.playwright-cli/pwa-admin-desktop.png`) and mobile (`390x844`, `.playwright-cli/pwa-admin-mobile.png`) layouts — zero horizontal overflow, clean metric cards, accurate SW status (`active`, `path-to-cgl-v2`), and explicit `Server-Authoritative Control Boundary` notice.
- **Student Remote Control Gate (`MAINTENANCE` -> Offline -> `DISABLED` -> `ACTIVE`)**:
  - Confirmed `app-control.json` bypassed SW cache (`NetworkOnly`, `6` intercepted live requests with `swCount: 1`).
  - Under `MAINTENANCE`, `RemoteControlScreen` rendered the owner message on desktop (`1440x900`, `.playwright-cli/pwa-r2-maint-gate.png`) and mobile (`390x844`, `.playwright-cli/pwa-r2-maint-mobile.png`, `scrollWidth === clientWidth === 390`).
  - Simulated offline reload (`net::ERR_FAILED` on `app-control.json`): **`MAINTENANCE` remained enforced** via `getcgl_remote_control_state_v1`.
  - Switched to `DISABLED` and clicked **Recheck Status**: disabled screen rendered immediately.
  - Switched back to `ACTIVE` and clicked **Recheck Status**: gate cleared and normal student portal restored cleanly.
  - Verified seeded `localStorage` student sentinel (`getcgl_local_db_v1`) remained **100% intact** across all transitions.
  - Uncaught `pageerror` count: `0`; unexpected console errors: `0`.

### Round 2 — Real Isolated `/SSC-CGL/` Service Worker Migration (`http://127.0.0.1:4177/SSC-CGL/`)
- **Phase A (Legacy Full PWA `2.3.0-legacy`, cache `path-to-cgl-v1`)**:
  - Registered SW at scope `http://127.0.0.1:4177/SSC-CGL/`, populated cache `path-to-cgl-precache-app-path-to-cgl-v1`.
  - Seeded synthetic student `localStorage` (`getcgl_local_db_v1`), IndexedDB (`PathToCglOfflineDb` -> `attempts` -> `idb-att-1` / `damini_01`), unrelated same-origin cache (`unrelated-other-app-v1`), and `google-fonts-cache`.
  - Switched browser offline (`context.setOffline(true)`) and reloaded: legacy PWA loaded offline from SW precache (`offlineBodyLen: 1187`).
- **Phase B (Swap Server to Maintenance-Only Build `2.4.0-maint`, cache `path-to-cgl-maint-v2`, `MAINTENANCE` status)**:
  - Reconnected browser and triggered update check: new Service Worker installed, activated, claimed the client, and **automatically reloaded** into the Maintenance-Only screen (`.playwright-cli/pwa-r2-migration-maint.png`, showing `App Version: 2.4.0-maint` and `Cache: path-to-cgl-maint-v2`).
  - **Verified Post-Migration State**:
    - `oldPrecacheDeleted`: `true` (`path-to-cgl-precache-app-path-to-cgl-v1` removed)
    - `newPrecachePresent`: `true` (`path-to-cgl-precache-app-path-to-cgl-maint-v2` active)
    - `unrelatedCacheKept`: `true` (`unrelated-other-app-v1` preserved)
    - `fontsCacheKept`: `true` (`google-fonts-cache` & `gstatic-fonts-cache` preserved)
    - `localStorageIntact`: `true` (`getcgl_local_db_v1` preserved)
    - `indexedDbIntact`: `true` (`PathToCglOfflineDb` record `idb-att-1` preserved)
- **Phase C (Reactivation to `ACTIVE`)**:
  - Updated `app-control.json` to `ACTIVE` and clicked **Recheck Status**: transitioned cleanly to `Service Reactivated` (`Path to CGL is Back Online`, `.playwright-cli/pwa-r2-migration-reactivated.png`) with `Reload Into Active App` button and `0` page errors.

---

## 4. Verified Maintenance-Only Release Artifact

- **Path**: `/tmp/path-to-cgl-backups/path-to-cgl-maintenance-release.zip`
- **Size**: `201,603` bytes (`16` files)
- **SHA-256**: `46c889b311c25991c821dafd1a38603e0e52364cc1e7369390864dc77100966b`
- **Manifest Verification**: `scope`, `start_url`, and `id` all strictly `/SSC-CGL/`.
- **Security / Exclusion Audit**: `0` forbidden hits (no student chunks, no exam engine, no question banks, no Firebase SDK, no `assets/aistudio/`, no secrets).
- **Repository Hygiene**: `public/app-control.json` in the development workspace remains `ACTIVE` (only the standalone maintenance ZIP packages `MAINTENANCE`).
