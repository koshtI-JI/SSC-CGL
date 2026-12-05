# PATH TO CGL v2.4.0 — Repository Cleanup & Dependency Reproducibility Report

- **Date**: 2026-11-19
- **Status**: **COMPLETED & VERIFIED**

---

## 1. Legacy PWA & Obsolete Build Artifacts Removed

| Artifact / Directory | Previous State | Action Taken | Verification |
|---|---|---|---|
| `dev-dist/` (`registerSW.js`, `sw.js`, `workbox-7b16fee0.js`, `workbox-afac4cd2.js`) | Present on disk from earlier VitePWA dev sessions | Deleted permanently (`delete_dir`) + added `dev-dist/` to `.gitignore` and `npm run clean` | Asserted absent by `src/utils/noServiceWorkerBuild.test.ts` |
| `public/assets/aistudio/` (5 internal prompt/plan/log files) | Present in `public/`, copied into `dist/` and `dist-maintenance/` | Backed up with SHA-256 checksums to `/tmp/path-to-cgl-owner-private-backup/` and deleted | Asserted absent by `privacyScanner` & `noServiceWorkerBuild.test.ts` |
| Permanent SW / Workbox / `manifest.webmanifest` | Verified removed from `src/`, `dist/`, and `dist-maintenance/` | Added repo-wide automated scan in `src/utils/noServiceWorkerBuild.test.ts` | 0 unexpected SW/Workbox/manifest files across repository |

### Preserved Intentional Assets
- Browser / favicon / touch icons preserved in `public/`: `icon.svg`, `apple-touch-icon.png`, `pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`.
- Isolated opt-in temporary migration worker builder preserved: `scripts/build-sw-cleanup.mjs` -> `dist-sw-cleanup/sw.js` (NEVER emitted into `dist/` or `dist-maintenance/`).

---

## 2. Updated `.gitignore` & `clean` Script

`.gitignore` now explicitly excludes:
- `node_modules/`, `build/`, `dist/`, `dist-maintenance/`, `dist-sw-cleanup/`, `dist-sw-cleanup-release/`, `dev-dist/`
- `coverage/`, `reports/`, `.aistudio/`, `.playwright-cli/`, `.dev-task-artifacts/`, `.health-artifacts/`
- `.DS_Store`, `*.log`, `.env*` (`!.env.example`)

`package.json` `"clean"` script updated to:
```bash
rm -rf dist dist-maintenance dist-sw-cleanup dist-sw-cleanup-release dev-dist
```

---

## 3. Reproducible Dependencies (`package-lock.json`) & `npm ci` Verification

- **Root Cause Found**: The repository previously contained `bun.lock` with no `package-lock.json`, causing `npm ci` (required by `.github/workflows/dev-task-verify.yml` and `.github/workflows/health-check.yml`) to fail. Additionally, an unused `devDependencies` entry `"esbuild": "^0.25.0"` conflicted with `vite@8.3.8`'s optional peer dependency (`esbuild: "^0.27.0 || ^0.28.0"`).
- **Fix Applied**:
  1. Verified zero direct imports of `esbuild` in `src/`, `scripts/`, or `vite.config.ts` and removed the unused conflicting `"esbuild": "^0.25.0"` pin from `package.json`.
  2. Generated `package-lock.json` (`lockfileVersion: 3`, 341 resolved packages, 106 KB) compatible with Node `>=22`.
  3. Tested `npm ci --no-audit --no-fund` in a clean isolated temp directory (`/tmp/path-to-cgl-ci-test` containing only `package.json` and `package-lock.json`) -> **PASSED (`added 308 packages in 21s`)**.

---

## 4. Cache Ownership & Fallback Classification Hardening

- **Cache Cleanup Ownership (`src/utils/cacheCleanup.ts` & `scripts/build-sw-cleanup.mjs`)**:
  - Replaced broad prefix matching (`path-to-cgl-precache-`, `path-to-cgl-runtime-`, `path-to-cgl-app-`) with exact legacy versioned regex patterns:
    - `/^path-to-cgl-precache-(?:app|runtime)-path-to-cgl-(?:maint-)?v\d+(?:[.\-_a-z0-9]*)?$/i`
    - `/^path-to-cgl-(?:app|runtime)-v\d+(?:[.\-_a-z0-9]*)?$/i`
  - Added strict `expectedAppScopeUrl` validation and exact Workbox scope termination checks (`after === '' || after.startsWith('#') || after.startsWith('?')`) so sibling apps on `koshti-ji.github.io` (e.g., `/OTHER-APP/`, `/SSC-CGL-2/`, root `/`, or conflicting custom prefixes like `path-to-cgl-sibling-app-v1`) can **never** have their caches deleted.
- **Question/Data Fallback Classification (`src/utils/localFallbackStore.ts`)**:
  - Removed `aborted` and `failed-precondition` from `shouldFallbackToLocalOnError()`.
  - Fallback now triggers **exclusively** on genuine offline, transport/network (`failed to fetch`, `network error`), availability (`unavailable`), timeout (`deadline-exceeded`, `RemoteWriteTimeoutError`), and quota/resource exhaustion (`resource-exhausted`) errors.
  - Explicitly returns `false` on `permission-denied`, `unauthenticated`, `auth/*`, `failed-precondition`, `aborted`, `invalid-argument`, `already-exists`, `not-found`, `out-of-range`, `data-loss`, `internal`, `unimplemented`, `cancelled`, and schema/application logic errors.
