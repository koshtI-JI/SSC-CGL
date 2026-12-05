# Path to CGL — Remote Application Control & Authorization Architecture

**Module Scope**: Features A, B, F, and G (Typed Remote Control, Server-Authoritative Authorization, Admin App Control Panel, and Operational Diagnostics)
**Development Branch**: `repair/path-to-cgl`
**Production Status**: Untouched (`https://koshti-ji.github.io/SSC-CGL/` remains unpublished; zero writes to production Firestore or live `firestore.rules`)

---

## 1. Remote Control Data Model (`public/app-control.json`)

Path to CGL uses a static, network-only JSON control document served from `${BASE_URL}app-control.json` (`src/utils/remoteControl.ts`):

```json
{
  "status": "ACTIVE",
  "message": "",
  "minimumAppVersion": "2.4.0",
  "latestAppVersion": "2.4.0",
  "updatedAt": "2026-11-18T12:00:00.000Z",
  "policyVersion": 1,
  "strictOnlineLease": {
    "enabled": false,
    "maxOfflineHours": 72
  }
}
```

### Supported States

| State | Behavior on Student Routes (`/`, `/dest-simulator`, mocks) | Behavior on Admin Route (`/#/om`) | Local Student Data (`localStorage` / `IndexedDB`) |
| --- | --- | --- | --- |
| `ACTIVE` | Normal full student experience. | Normal Super Admin Control Center. | Preserved intact. |
| `MAINTENANCE` | Full-screen `RemoteControlScreen` showing owner maintenance notice, online/offline badge, version/policy metadata, and **Recheck Status**. Blocks exam launches, dashboard, and login. | Remains accessible on `/#/om` (unless Admin enters *Preview Student View*, which respects the gate). | **100% preserved** (zero deletion). |
| `DISABLED` | Full-screen `RemoteControlScreen` showing owner disabled/offline notice and **Recheck Status**. Blocks all student usage. | Remains accessible on `/#/om` for diagnostics and payload preparation. | **100% preserved** (zero deletion). |

### Strict Parsing & Malformed-Payload Protection
- `parseRemoteControlDocument()` rejects non-object JSON, unknown status values, invalid ISO timestamps, or out-of-range `policyVersion` integers (`1..10000`).
- `sanitizeControlText()` strips control characters (`\u0000-\u001F`, `\u007F`), strips `<` / `>`, normalizes whitespace, and enforces a 400-character message bound.
- Invalid or unreachable responses never overwrite a valid last-known state with garbage.

---

## 2. Network-Only Fetching & Offline Lock Semantics

1. **Service Worker Bypass**: `src/sw.ts` registers an explicit Workbox `NetworkOnly` route for `/app-control\.json$/` and `vite.config.ts` excludes `**/app-control.json` from `injectManifest` precaching.
2. **Cache Busting & Timeout**: `fetchRemoteControlDocument()` appends `?t=<epochMs>`, sends `cache: 'no-store'` with `Cache-Control: no-cache, no-store, must-revalidate` and `Pragma: no-cache`, and enforces a `6000ms` `AbortController` timeout.
3. **Checking Cadence (`src/hooks/useRemoteControl.ts`)**:
   - Immediately on application startup.
   - On `document.visibilitychange` (returning to visible tab).
   - On `window.online` network reconnection.
   - Conservative `5-minute` polling while online and tab-visible (in-flight requests are deduplicated).
   - Manually on demand via **Recheck Status** (`RemoteControlScreen`) or **Check Remote Status** (`AdminAppControlPanel`).
4. **Offline Persistence Invariant (`getcgl_remote_control_state_v1`)**:
   - Once a device receives an authoritative `MAINTENANCE` or `DISABLED` response, that record is persisted locally.
   - If the device subsequently goes offline or reloads without connectivity, `applyFailedRemoteControlCheck()` **keeps `MAINTENANCE` or `DISABLED` enforced** — it never silently reverts to `ACTIVE`.
   - Service unlocks only after a fresh authoritative `ACTIVE` response is received from the network.
5. **Optional Strict-Online Lease (`strictOnlineLease`)**:
   - **Disabled by default** (`enabled: false`, `maxOfflineHours: 72`) to preserve Path to CGL's offline-capable cohort experience.
   - If the owner explicitly enables it in `app-control.json`, devices offline longer than `maxOfflineHours` since the last authoritative confirmation are gated until they reconnect and verify status.

---

## 3. Server-Authoritative Control Authorization (Security Boundary)

Frontend Admin login on `/#/om` is **not** a server-authoritative write credential for global application control:
- `evaluateControlWriteAuthorization()` explicitly rejects:
  - Any `student` or `anonymous` actor.
  - Any frontend `admin` session lacking server-verified Firebase Auth admin claims.
- **No secrets in browser**: Zero GitHub PATs, zero Firebase Admin SDK credentials, and zero `VITE_*` write tokens are stored in code, `.env`, `localStorage`, or `sessionStorage`.
- **Owner-Only Publishing Channel (`.github/workflows/app-control.yml`)**:
  - Triggered strictly via manual `workflow_dispatch` by the authenticated GitHub repository owner.
  - Uses only GitHub Actions' built-in short-lived `GITHUB_TOKEN` inside the runner.
  - Enforces bounded dropdown choices (`ACTIVE` | `MAINTENANCE` | `DISABLED`), message sanitization (<= 400 chars), semver validation, and blocks execution against `main`, `master`, and `gh-pages`.
  - Commits the validated `public/app-control.json` update on the development branch and uploads a release snapshot artifact — **never** deploys production GitHub Pages automatically.

---

## 4. Admin Application Control & PWA Diagnostics (`/#/om` -> `App & PWA`)

Implemented in `src/components/AdminAppControlPanel.tsx` (lazy-loaded in `AdminControlCenter.tsx` so zero bytes are added to the student bundle):
- Displays installed version, build mode, minimum/latest published version, Service Worker registration/waiting status, active cache version (`path-to-cgl-v2`), policy source, last successful status check, last update check, and last maintenance change.
- Provides safe controls:
  - **Check Remote Status**: runs an authoritative `no-store` check of `app-control.json`.
  - **Check for Updates**: invokes `registration.update()`.
  - **Apply Pending Update Safely**: respects the 5-point protected-session guard before reloading.
  - **Workflow Input Draft & JSON Validator**: drafts and copies validated `app-control.json` payloads and links directly to the owner-only GitHub Actions workflow.
  - **Preview Screen Locally**: renders `RemoteControlScreen` inside a clearly labeled local modal without altering remote production state.
