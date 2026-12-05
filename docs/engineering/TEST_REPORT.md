# Test & Verification Report — Path to CGL v2.5.0

All automated unit tests, live HTTP/WebSocket integration tests, static type checks, production/maintenance/cleanup build gates, privacy scans, and real headless Chromium QA checks were executed directly in this workspace.

---

## 1. Automated Test Suite (`npm test`)

- **Runner**: `node scripts/run-all-tests.mjs` (auto-discovers all `*.test.ts` files).
- **Result**: **220 / 220 tests passing** (`0` failures, `0` skipped).
- **Coverage Highlights**:
  - Deterministic M1 scoring (`6C, 8W, 1S = 8/30`, negative loss, skip gain, correction swing, 3 accuracy formulas).
  - M2 official Tier-I/Tier-II vs. practice cutoff evaluation.
  - M3 strict 3-ID micro-topic filtering (`hasBroadFallback: false`), Read-vs-Mastery badge invariant, legacy `'ambiguous'` classification.
  - M4 camera policy (`'optional' | 'required'`).
  - XSS-safe Markdown block parser and `javascript:` / `data:` PDF link rejection.
  - Group Mock Test state machine, cryptographic 8-char room codes, canonical scoring, and multi-key deterministic tie-breaking.
  - Private repository schemas, RBAC path traversal blocking, payload secret guard, monotonic multi-device merge.
  - Live HTTP + WebSocket gateway integration (`server.ts` + `GroupRoomHub` + `GitHubGatewayStore` in `local_gateway_fs` mode).

> **Honesty Note**: Live remote GitHub API commits (`github_private_repo` mode) were **not** executed against a remote repository in this workspace because `GITHUB_STORAGE_TOKEN` is intentionally unset in local development and remote repositories must not be mutated without owner action.

---

## 2. Static Checks & Build Gates

| Gate | Command | Result |
| --- | --- | --- |
| TypeScript Check | `npx tsc --noEmit` (`lint_applet`) | **0 errors** |
| Production Build (Subpath) | `BASE_PATH=/SSC-CGL/ npm run build` | **Passed** (`0` Service Workers in `dist/`) |
| Maintenance Build | `npm run build:maintenance` | **Passed** (`0` Service Workers in `dist-maintenance/`) |
| SW Cleanup Dry-Run | `npm run deploy:sw-cleanup:dry-run` | **Passed** (isolated `dist-sw-cleanup-release/`) |
| Maintenance Dry-Run | `npm run deploy:maintenance:dry-run` | **Passed** |
| Privacy & Leak Scan | `npm run privacy:check` | **Passed** (`71` files scanned, `0` violations) |

---

## 3. Real Headless Chromium Verification (`playwright-cli`)

- **Health Check**: `GET /api/health` -> `{"ok":true,"version":"2.5.0","storageBackend":"local_gateway_fs","realtimeTransport":"websocket"}`.
- **Service Worker Audit**: `navigator.serviceWorker.getRegistrations().length === 0`.
- **Student Dashboard**: Verified crisp desktop (`1440x900`) and mobile (`390x844`) layouts with **0 console errors**.
- **Syllabus & Topic Tracker**:
  - Verified Hindi search (`सिन्धु घाटी`) and all 6 General Awareness groups.
  - Verified `Mark as Read (Padh Liya)` persisted across full browser reload via gateway (`modalPersistedRead: true`).
  - Verified Quick Revision offline fallback renders cleanly.
  - Verified exact question count parity (`2 exact Qs` on syllabus card and inside Topic Action Modal: `modalHas2ExactQs: true`).
- **Two-Browser WebSocket Group Mock Test**:
  - Launched simultaneous `Host` and `Friend` browser sessions connected via `/?groupRoom=<CODE>` deep link.
  - Verified live `participant:joined`, `Ready` toggle synchronization, and synchronized launch into the TCS iON Exam Engine with server-aligned countdown timers (`9m 52s` / `9m 50s`).
- **Admin Control Center (`/om`)**: Verified **Syllabus & Notes** manager and validation dashboard.
