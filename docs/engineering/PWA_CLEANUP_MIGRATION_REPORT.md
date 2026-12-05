# PATH TO CGL v2.4.0 — Legacy PWA Cleanup & Migration Report

- **Date**: 2026-11-19
- **Status**: **IMPLEMENTED & VERIFIED IN ISOLATED STAGING**

---

## 1. Two-Layer Cleanup Architecture (Zero Student Data Loss)

Because returning browsers with a previously installed legacy Service Worker (`CacheFirst` / Workbox precache) can intercept navigation requests **before** newly deployed HTML or JavaScript executes, Path to CGL implements a safe, two-layer migration strategy:

### Layer 1 — Earliest-Startup Client Cleanup (Always Active in Standard & Maintenance Builds)
- **Implementation**: `src/utils/legacySwCleanup.ts`, invoked immediately in `src/main.tsx` before React mounts (`void runLegacyServiceWorkerCleanup()`), and manually re-runnable from the Admin `App Control` panel (`Clean Legacy SW & Caches`).
- **Behavior**:
  1. Calls `navigator.serviceWorker.getRegistrations()` (NEVER calls `navigator.serviceWorker.register`).
  2. Checks `isOwnedServiceWorkerScope(reg.scope, appScopeUrl)` — unregisters **ONLY** registrations whose scope matches this exact deployment path (e.g., `https://koshti-ji.github.io/SSC-CGL/`). Never touches sibling GitHub Pages apps (`/OTHER-APP/`, `/PORTFOLIO/`, `/SSC-CGL-2/`) or root `/`.
  3. Calls `cleanupObsoleteAppCaches(caches, { activeCacheNames: [], scopeUrl: appScopeUrl, preserveFontCaches: true })` to delete **ONLY** owned Path to CGL caches:
     - `path-to-cgl-precache-*`
     - `path-to-cgl-runtime-*`
     - `path-to-cgl-app-*`
     - `workbox-precache-*` strictly containing the exact app scope URL (`.../SSC-CGL/`)
  4. **Idempotent**: Safe on repeated loads and safe when Service Worker or Cache Storage APIs are absent.
  5. **Data Safety Guarantee**: Explicitly NEVER touches `IndexedDB`, `localStorage`, `sessionStorage`, or unrelated Cache Storage keys.

### Layer 2 — Opt-In Temporary One-Time Migration Cleanup Worker (Isolated Build)
- **Implementation**: `scripts/build-sw-cleanup.mjs` invoked **only** via `npm run build:sw-cleanup`, writing exclusively to `dist-sw-cleanup/sw.js`.
- **Crucial Separation**: Neither `BASE_PATH=/SSC-CGL/ npm run build` nor `npm run build:maintenance` emits `sw.js`. `dist-sw-cleanup/sw.js` is a standalone, optional 2.1 KB vanilla JS migration file (zero Workbox, zero precaching, zero `caches.put`).
- **Lifecycle during Temporary Owner Cleanup Window**:
  1. Returning browser with an active old `/SSC-CGL/sw.js` checks `/SSC-CGL/sw.js` on navigation when online.
  2. Temporary `sw.js` installs and calls `self.skipWaiting()` without opening or writing any caches.
  3. `fetch` handler is a pure no-op network passthrough (no `event.respondWith()`).
  4. On `activate`, it deletes ONLY owned Path to CGL caches & scope-matched `workbox-precache-*` entries, calls `self.registration.unregister()`, and navigates controlled window clients back to the clean network-direct release.
  5. After the temporary migration window closes, the owner removes `sw.js` (or unpublishes GitHub Pages to `None`).

---

## 2. Honest Migration Limitation (Offline Legacy Devices)

- **Browser Security Model Constraint**: If a user's browser installed the old Path to CGL PWA before GitHub Pages was set to `None` and **never connects to the hosted `/SSC-CGL/` URL while the temporary cleanup release is live**, no remote server can unregister that local Service Worker while the site returns 404 or while the device stays offline.
- **What Solves It**: Publishing a short, owner-approved temporary cleanup window (clean `dist/` + `dist-sw-cleanup/sw.js` at `/SSC-CGL/sw.js`) allows any returning online user to automatically unregister the old Service Worker and purge old shell caches on their next visit — after which GitHub Pages can be unpublished (`None`) and that browser will receive a direct HTTP 404.

---

## 3. Preserved Student Data Inventory

Verified 100% untouched during both unit tests (`src/utils/legacySwCleanup.test.ts`, `src/utils/cacheCleanup.test.ts`) and Chromium Staging Test A:
- Student LocalStorage database (`getcgl_local_db_v1`) including stable UIDs (`damini_01`, `demo_123`), attempts, XP ledger, Revision Vault, drafts, pending/failed sync ops, and backups
- Per-student DEST & Computer Knowledge history (`getcgl_dest_history_v1_<uid>`)
- Student IndexedDB store (`getcgl_offline_db_v1`)
- Unrelated origin caches (`workbox-precache-v2-.../OTHER-APP/`, `other-app-v3-cache`, `google-fonts-cache`)

---

## 4. Question Fallback Independence Verification

Verified in `src/utils/localFallbackStore.ts` and `src/utils/noServiceWorkerBuild.test.ts`:
- Question/data loading attempts Cloud Firestore first and falls back to bundled static GK/starter banks and dedicated localStorage/IndexedDB fallback **only** on genuine network/offline/quota/timeout failures — never via Service Worker or Cache Storage.
- `shouldFallbackToLocalOnError()` explicitly returns `false` for `permission-denied`, `unauthenticated`, and `auth/*` errors so authorization failures never silently downgrade to local fallback.
