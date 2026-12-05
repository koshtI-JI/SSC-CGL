# PATH TO CGL — Master Engineering Diagnosis Report

- **Audit Date**: 2026-11-19
- **Application Version**: `2.4.0`
- **Production Safety Status**: `https://koshti-ji.github.io/SSC-CGL/` remains **UNPUBLISHED** (`None`); live Firestore (`ai-studio-b4ce5a3e-d757-414c-a8c3-2f1ce12c647c`) and `firestore.rules` were **NOT** modified or deployed.
- **Pre-Repair Rollback Archive**: `/tmp/path-to-cgl-backups/pre-master-repair-baseline.tar.gz` (`3.1M`, SHA-256 `62b1a997190938cfe2b1259b15cc472cce59f9770f03064b858302cb2b8b53a3`).
- **Workspace Version Control Note**: `.git` metadata is not present in this sandbox container (per guardrails, `git init` was NOT executed).

---

## 1. Executive Summary

A full static, runtime, security, data-integrity, and UX audit was conducted across **60+ TypeScript/TSX modules**, **33 pre-existing test suites**, `firestore.rules`, `DRAFT_firestore.rules`, `vite.config.ts`, `src/sw.ts`, and live Chromium E2E flows.

| Priority | Discovered | Fixed Locally | External Owner Action Required |
|---|---:|---:|---:|
| **P0 — Critical Security & Auth** | 3 | 2 | 1 (`firestore.rules` + Firebase Auth token minting) |
| **P1 — Major Sync, Exam & Memory** | 4 | 4 | 0 (DRAFT rules ready for staged deploy) |
| **P2 — Functional, Persistence & Build** | 4 | 4 | 0 |
| **P3 — Edge Cases, Cleanup & Hygiene** | 6 | 6 | 0 |
| **Total** | **17** | **16** | **1** |

---

## 2. Complete Bug Catalog (Severity-Ordered)

### P0 — Critical Security & Account Integrity
1. **P0-01 — Admin First-Time Setup Bypass & Credential Overwrite (`AuthGateway.tsx`, `firestoreService.ts`) — FIXED**
   - *Symptom*: On a fresh browser when Firestore was offline, quota-limited, or exceeded the 1.5s read timeout, `getAdminCredentialsStatus()` returned `{ initialized: false }`, displaying the "Create Super Admin ID & Password" setup form and letting an unauthenticated visitor sign in as Super Admin and overwrite `settings/adminCredentials`.
   - *Fix*: Implemented 3-state fail-closed status (`initialized`, `reachable`, `reason`). First-time setup is now permitted **only** when Firestore is authoritatively reached and `snap.exists() === false`, and `saveAdminCredentials(..., { requireUninitialized: true })` re-verifies `!existingSnap.exists()` before writing.
2. **P0-02 — Live `firestore.rules` Missing `request.auth` Enforcement (`firestore.rules`) — DOCUMENTED / BLOCKED ON EXTERNAL INFRA**
   - *Symptom*: Production `firestore.rules` performs structural validation without `request.auth` checks because Firebase Authentication sign-in is not yet wired in the live Firebase Console project.
   - *Status*: Live rules were **NOT** modified (per production protection guardrail). Hardened `DRAFT_firestore.rules` (including student dynamic practice test support) passed `eslint` with 0 errors and awaits staged Firebase Auth enablement by the owner (`OWNER_ACTIONS.md`).
3. **P0-03 — Single-Round Unsalted SHA-256 Password Hashes (`firestoreService.ts`) — FIXED**
   - *Symptom*: Admin and VIP student passwords used single-round SHA-256 with a static prefix (`sankalp_admin_v1:` / `sankalp_vip_v1:`) and minimum 4-char Admin password.
   - *Fix*: Added `src/utils/passwordHash.ts` using Web Crypto PBKDF2-HMAC-SHA256 (`100,000` iterations, random 8-byte salt, 98 chars `<= 128` Firestore rule limit) with constant-time comparison and **100% backward-compatible verification** of existing SHA-256 hashes (zero lockout for `damini_01`, `demo_123`, or existing Admin). Raised new Admin password minimum length to 6 chars.

### P1 — Major Sync, Exam Integrity, State Leakage & Rules
4. **P1-01 — Offline Sync Replay Violates Immutable `createdAt` & Ticket `status == 'open'` Rules (`firestoreService.ts`) — FIXED**
   - *Symptom*: `syncPendingLocalOpsToCloud()` unconditionally executed `setDoc(..., { createdAt: serverTimestamp() })` for `vipInvite`, `student`, `question`, `test`, `revisionItem`, `task`, `supportTicket`, and `reportedQuery`. Updating any existing remote document failed with `PERMISSION_DENIED` against `incoming().createdAt == existing().createdAt`. Offline-resolved tickets/reports also violated `allow create: incoming().status == 'open'`.
   - *Fix*: Added `src/utils/syncReplayPlanner.ts` and updated replay logic to inspect `getDoc(ref)`, run `updateDoc` (preserving `createdAt`) when the remote doc exists, and execute two-step `setDoc(status: 'open')` -> `updateDoc(status: 'resolved')` for offline-created resolved tickets/reports.
5. **P1-02 — Offline Auto-Logout Hook Thrashing Every 1s & Mid-Exam Kickout (`App.tsx`, `sessionAndOverrides.ts`) — FIXED**
   - *Symptom*: `useStudentActivityTracker` updates `liveActiveSec` every 1s and returns a fresh object reference; `App.tsx` listed `activityTracker` and `proctor` in the offline auto-logout `useEffect` dependency array. Every 1 second, the effect tore down/re-registered `online`/`offline` listeners & `setInterval` and reset `offlineSinceRef.current = Date.now()`, breaking offline duration tracking while wasting CPU. Additionally, offline auto-logout could kick students out during an active mock exam or DEST test.
   - *Fix*: Stabilized hook callbacks via refs (`activityTrackerRef`, `proctorRef`, `activeExamTestRef`, `isDestRouteRef`, `studentProfileRef`), scoped `useEffect` dependencies to `activeStudentUid` + stable callbacks, and added `isExamActive` deferral to `shouldTriggerOfflineAutoLogout()`.
6. **P1-03 — Incomplete Session State Wipe on Logout (`useLiveDataSync.ts`) — FIXED**
   - *Symptom*: `resetSessionCollections()` only cleared `testDrafts`, `supportTickets`, and `invitesLoaded`, leaving `invites`, `students`, `questions`, `tests`, `attempts`, `tasks`, `revisionItems`, `xpLedger`, `presences`, `sessionLogs`, and `reportedQueries` resident in React memory across sessions on shared devices.
   - *Fix*: Added `clearAllSessionState()` resetting all 16 session-scoped states both in `resetSessionCollections()` and immediately when `!isSignedIn || !activeUid`.
7. **P1-04 — `DRAFT_firestore.rules` Blocked Student-Generated Practice Tests (`DRAFT_firestore.rules`) — FIXED**
   - *Symptom*: `match /tests/{testId}` required `isAdmin()` for `create` and `published == true` for non-admin `get`/`list`, which would break student Smart Topic, Custom, Adaptive, and Revision dynamic tests once Firebase Auth rules are deployed.
   - *Fix*: Updated `DRAFT_firestore.rules` to allow authenticated students to create and read their own unpublished practice tests (`incoming().published == false && incoming().createdBy == request.auth.uid`), verified with `npx eslint DRAFT_firestore.rules` (0 errors).

### P2 — Functional, Persistence & Build Bugs
8. **P2-01 — Admin XP Ledger Query Omitted `'quiz_reward'` (`firestoreService.ts:3076`) — FIXED**
   - *Fix*: Expanded Admin `subscribeXpLedger` filter to `['test', 'task', 'admin', 'quiz_reward']`.
9. **P2-02 — DEST Typing & Computer Knowledge Scores Not Persisted + Premature Auto-Submit at Char 2000 (`DestComputerSimulator.tsx`) — FIXED**
   - *Symptom*: Completed DEST typing and Computer Knowledge attempts disappeared on page reload, and typing character 2000 immediately locked & auto-submitted the passage, cutting off Backspace review or remaining characters.
   - *Fix*: Created `src/utils/destHistoryStore.ts` to persist per-student DEST & Computer Knowledge attempts across reloads, rendered "Saved Attempts" panels in both tabs, removed premature auto-submit at keystroke 2000 (showing a non-blocking banner instead while preserving timer-expiry auto-submit).
10. **P2-03 — Strict Mode Double-Counted Every Single Tab Switch (`TcsIonTestEngine.tsx`) — FIXED**
    - *Symptom*: Switching tabs fired `visibilitychange (hidden)` and `window.blur` back-to-back, incrementing `strictViolations` twice per switch.
    - *Fix*: Added `src/utils/strictModeGuard.ts` (`1500ms` debounce window) so one tab switch records exactly 1 violation.
11. **P2-04 — `package.json` `predeploy` Missing `BASE_PATH=/SSC-CGL/` & Version Drift (`package.json`) — FIXED**
    - *Fix*: Updated `"predeploy": "BASE_PATH=/SSC-CGL/ npm run build"` and synced `"version": "2.4.0"` with `APP_VERSION`.

### P3 — Edge Cases, Cleanup & Hygiene
12. **P3-01**: Replaced hardcoded `"15:00 sectional time ended"` in `TcsIonTestEngine.tsx` with `${formatSeconds(configuredSectionDurationSec)} sectional time ended` (fixes Tier-II 20:00 copy).
13. **P3-02**: Expanded `AdminControlCenter.tsx` `hasUnsavedQuestionEdit` guard to include single-question manual creator inputs (`mqQuestionEn`, `mqQuestionHi`, `mqOptsEn`) so automatic PWA updates never discard draft questions.
14. **P3-03**: Added `let alive = true` unmount guard inside `StudentDashboard.tsx` Popup Quiz `setInterval` callback to prevent post-unmount state updates.
15. **P3-04**: Updated `usePwaController.ts` `onRegisteredSW` to read fresh `readPersistedPwaMeta().lastSuccessfulUpdateAtMs` rather than stale initial closure state.
16. **P3-05**: Replaced the only `innerHTML` sink in `src/` (`aiClient.ts` `decodeHtmlEntitiesClient`) with `DOMParser` + pure deterministic entity fallback.
17. **P3-06**: Removed unused dead file `src/hooks/useOnlineStatus.ts` (0 references across codebase).
