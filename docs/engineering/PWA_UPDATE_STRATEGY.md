# Path to CGL — Intelligent Zero-Data-Loss PWA Update Strategy

**Module Scope**: Features C, D, and E (Custom Workbox `injectManifest` Service Worker, Safe Automatic Updates, Scoped Cache Cleanup, and Emergency Maintenance-Only Build Mode)
**Development Branch**: `repair/path-to-cgl`

---

## 1. Custom Workbox `injectManifest` Service Worker (`src/sw.ts`)

Path to CGL migrated from VitePWA's generated `prompt` Service Worker to a first-party Workbox `injectManifest` Service Worker (`vite.config.ts`, `src/sw.ts`) while preserving exact `/SSC-CGL/` scope compatibility (`start_url`, `scope`, and `id` derived from `BASE_PATH`):

- **Versioned Cache Naming**:
  - `setCacheNameDetails({ prefix: 'path-to-cgl-precache', suffix: APP_CACHE_VERSION, precache: 'app', runtime: 'runtime' })`
  - Current standard build cache: `path-to-cgl-precache-app-path-to-cgl-v2` (overridable via `APP_CACHE_VERSION` env var).
- **Precache Exclusions**:
  - `globIgnores: ['**/app-control.json', '**/assets/aistudio/**']` guarantees the remote control document and workspace prompt artifacts are never precached.
- **Routing Strategy**:
  - `app-control.json` -> `NetworkOnly` (strictly live server status).
  - SPA navigation requests -> `NavigationRoute` serving the precached `index.html` while denylisting `/app-control.json` and `/sw.js`.
  - Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`) -> `CacheFirst` in dedicated `google-fonts-cache` and `gstatic-fonts-cache` buckets.
- **Controlled Activation (No Blind `skipWaiting`)**:
  - The installing Service Worker does **not** blindly call `self.skipWaiting()` during `install`.
  - Instead, it waits until the active client confirms it is safe and posts `{ type: 'SKIP_WAITING' }`.
  - On `activate`, the Service Worker runs `cleanupOutdatedCaches()`, executes `cleanupObsoleteAppCaches(caches, currentCacheVersion, registration.scope)`, calls `self.clients.claim()`, and broadcasts `{ type: 'SW_ACTIVATED', version, cacheVersion, deletedCaches }`.

---

## 2. Five-Point Protected-Session Update Guard (`src/utils/pwaUpdateGuard.ts`)

Automatic update activation and page reload are **blocked** whenever ANY protected activity is active:

1. `activeExamOpen` — student is actively taking a timed TCS iON mock test (`TcsIonTestEngine`).
2. `isDestActive` — student is in the DEST Typing & Computer Simulator (`/dest-simulator`).
3. `hasUnsavedQuestionEdit` — Admin has unsaved question edits or batch upload drafts in `AdminControlCenter`.
4. `hasUnsavedCodeEdit` — Admin has unsaved file buffers in Dev Studio (`LiveCodeEditorPanel` -> `LiveCodeEditorContextSnapshot.hasUnsavedChanges`).
5. `hasCriticalLocalWritePending` — `LiveDataContext` reports queued local writes syncing to Firestore (`syncHealth.pendingCount > 0`).

### Automatic vs. Deferred Behavior (`src/hooks/usePwaController.ts`, `src/components/PwaUpdateBanner.tsx`)
- **When NOT in a protected session**:
  - Startup, tab visibility return, network reconnect, and conservative 15-minute online checks call `registration.update()`.
  - When a waiting Service Worker is detected, the controller verifies the `sessionStorage` anti-reload-loop guard (`SW_RELOAD_COOLDOWN_MS = 60_000`) and automatically triggers `updateServiceWorker(true)` (`SKIP_WAITING` -> `controllerchange` -> single clean reload).
- **When IN a protected session**:
  - The waiting update is **queued** — no disruptive reload occurs, no exam timer resets, and no form input is lost.
  - A compact, non-blocking `Update queued` status notice indicates that the update will apply automatically as soon as the session ends.
  - Once all 5 guard flags clear, the queued update applies automatically.
- **Manual Fallback**:
  - If the cooldown guard throttles an automatic reload or activation fails, `PwaUpdateBanner` presents a manual **Reload to Update** button so users are never stuck on an outdated version.

---

## 3. Scoped Cache Cleanup (`src/utils/cacheCleanup.ts`)

`selectObsoleteAppCaches()` enforces strict cache ownership boundaries before any `caches.delete()` call:
- **Deleted (obsolete Path to CGL caches only)**:
  - Previous `path-to-cgl-precache-*` or `path-to-cgl-runtime-*` buckets whose version suffix differs from the active `APP_CACHE_VERSION`.
  - Legacy Workbox `workbox-precache-*` buckets whose suffix strictly matches the current registration scope URL (e.g., `http(s)://<host>/SSC-CGL/`).
- **Preserved (never touched)**:
  - Active `path-to-cgl-precache-app-${APP_CACHE_VERSION}` cache.
  - `google-fonts-cache` and `gstatic-fonts-cache`.
  - Any unrelated same-origin application caches (e.g., other GitHub Pages repositories under `https://koshti-ji.github.io/<other-repo>/`).
  - **All student storage**: `localStorage`, `sessionStorage`, and `IndexedDB` (`PathToCglOfflineDb`) are never cleared by the Service Worker or cache cleanup utility.

---

## 4. Emergency Maintenance-Only Release Mode (`npm run build:maintenance`)

Implemented via `src/MaintenanceApp.tsx` + Vite `@app-entry` alias switching (`APP_RELEASE_MODE=maintenance`, `BASE_PATH=/SSC-CGL/`, output to `dist-maintenance/`):
- **Minimal Footprint**: Entry bundle is `34.95 kB` (`9.90 kB` gzip); total precache is `19 entries (605.98 KiB)` vs. `40 entries (3994.30 KiB)` for the full application.
- **Zero Student App Exposure**: Contains **zero** student dashboard, exam engine, question bank JSON, Admin console, or Firebase runtime code.
- **Same Scope & Clean Replacement**: Uses the exact `/SSC-CGL/` manifest `scope`/`start_url`/`id` and `sw.js` URL so returning devices with the older cached PWA automatically download and activate the maintenance Service Worker, evict obsolete Path to CGL precaches, and display the Maintenance screen while keeping student LocalStorage/IndexedDB intact.
- **Graceful Reactivation**: When `app-control.json` later returns `ACTIVE`, `MaintenanceApp` automatically checks for a newly published full-app Service Worker and offers a green **Service Reactivated / Reload Into Active App** prompt.
