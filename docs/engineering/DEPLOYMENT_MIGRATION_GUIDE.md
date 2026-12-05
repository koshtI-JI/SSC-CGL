# PATH TO CGL v2.4.0 — Deployment & Temporary SW-Cleanup Migration Guide

- **Date**: 2026-11-19
- **Current Production State**: `https://koshti-ji.github.io/SSC-CGL/` remains **UNPUBLISHED** (`GitHub Pages source = None`). No live deployment was executed.

---

## 1. Root Cause of the Previous `predeploy` Overwrite Trap

Previously, copying `dist-sw-cleanup/sw.js` manually into `dist/` and running `npm run deploy` triggered `"predeploy": "BASE_PATH=/SSC-CGL/ npm run build"`, which rebuilt `dist/` from scratch and **silently wiped `dist/sw.js`** before `gh-pages -d dist` published.

## 2. Repaired Isolated Release Pipeline (`scripts/deploy-sw-cleanup.mjs`)

`scripts/deploy-sw-cleanup.mjs` eliminates the `predeploy` trap permanently while keeping `dist/` and `dist-maintenance/` 100% Service-Worker-free:

1. Builds the chosen network-direct bundle (`dist/` for `--mode=standard` or `dist-maintenance/` for `--mode=maintenance`) with automated pre/post privacy checks.
2. Verifies `dist/` (or `dist-maintenance/`) contains **0** Service Worker, Workbox, or manifest files.
3. Generates the isolated one-time cleanup worker (`dist-sw-cleanup/sw.js`) with zero Workbox dependencies, zero precaching, zero `caches.put`, and strict Path to CGL versioned cache ownership validation.
4. Assembles an isolated release folder `dist-sw-cleanup-release/` containing the built app + `sw.js` at exact `/SSC-CGL/sw.js`.
5. Runs `node scripts/check-public-privacy.mjs dist-sw-cleanup-release` to block any privacy/secret leaks.
6. Defaults to `--dry-run` (NEVER publishes unless `--publish` is explicitly passed).
7. When `--publish` is explicitly invoked by the owner, runs `npx gh-pages -d dist-sw-cleanup-release` directly — completely bypassing `npm run deploy` / `predeploy`.

---

## 3. Safe Commands (Dry-Run vs Explicit Owner Publish)

### Stage & Verify Locally (Safe — Never Touches GitHub Pages)
```bash
# Dry-run standard network-direct app + temporary /SSC-CGL/sw.js cleanup worker
npm run deploy:sw-cleanup:dry-run

# Dry-run maintenance page + temporary /SSC-CGL/sw.js cleanup worker
npm run deploy:maintenance:dry-run
```
Both commands were executed and verified in this workspace:
- `dist/` -> 35 files, **0 SW/Workbox/manifest files**, 0 privacy violations.
- `dist-maintenance/` -> 13 files, **0 SW/Workbox/manifest files**, 0 privacy violations.
- `dist-sw-cleanup-release/` -> 14 files (maintenance mode) or 36 files (standard mode) including exact `/SSC-CGL/sw.js`, 0 privacy violations.

### Temporary Cleanup Window Publish (Owner Approval Required)
Choose **one** mode only when ready to clear legacy cached devices:
```bash
# Option A: Temporary maintenance screen + legacy SW cleanup
npm run deploy:maintenance

# Option B: Live network-direct app + legacy SW cleanup
npm run deploy:sw-cleanup
```
Ask active students to open `https://koshti-ji.github.io/SSC-CGL/` once while online. Their browsers will automatically replace the old Workbox SW, delete only owned Path to CGL caches, unregister the SW permanently, and preserve 100% of LocalStorage and IndexedDB progress.

### Post-Cleanup Permanent State (After 24–72 Hour Window)
- **To keep site permanently offline (real GitHub Pages HTTP 404)**: Set GitHub Pages publishing source back to **`None`**.
- **To run live permanently with zero Service Workers**: Deploy pure network-direct `dist/` via standard `npm run deploy` (which publishes `dist/` with **zero** `sw.js` and **zero** offline shell cache).

---

## 4. Zero-Risk Guarantees
- `dist/` and `dist-maintenance/` NEVER receive `sw.js`.
- `dist-sw-cleanup/` and `dist-sw-cleanup-release/` are gitignored and cleaned by `npm run clean`.
- Returning devices preserve 100% of `localStorage` (`getcgl_local_db_v1`) and `IndexedDB` student data.
- Sibling GitHub Pages apps on `koshti-ji.github.io` (e.g. `/OTHER-APP/`, `/SSC-CGL-2/`, root `/`) are never unregistered or evicted.
