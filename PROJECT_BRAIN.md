# Path to CGL — Project Brain (Control & Decision Source of Truth)

**Project:** Path to CGL — AI-Powered SSC CGL Preparation & Examination Platform  
**Production URL:** https://koshti-ji.github.io/SSC-CGL/  
**Current Phase:** **Product Transformation Phases A–G Complete (UI/UX, Unified Study Workspace, SSC Intelligence Engine, CBT/DEST Upgrades, SM-2 SRS & Admin Audit)**  
**Detailed Phase 0 Audit:** [MASTER_PROJECT_AUDIT.md](file:///g:/ssc-cgl/docs/engineering/MASTER_PROJECT_AUDIT.md) | **Redesign Proposal:** [PHASE_A_PRODUCT_AUDIT_AND_REDESIGN_PROPOSAL.md](file:///g:/ssc-cgl/docs/engineering/PHASE_A_PRODUCT_AUDIT_AND_REDESIGN_PROPOSAL.md) | **Feature Matrix:** [FEATURE_MATRIX.md](file:///g:/ssc-cgl/docs/engineering/FEATURE_MATRIX.md) | **Architecture Decisions:** [ARCHITECTURE_DECISIONS.md](file:///g:/ssc-cgl/docs/engineering/ARCHITECTURE_DECISIONS.md) | **Migration & Rollback Plan:** [FIREBASE_SECURITY_MIGRATION.md](file:///g:/ssc-cgl/docs/engineering/FIREBASE_SECURITY_MIGRATION.md)

---

## 1. Document Index

- **Master Project Audit (Phase 0):** [MASTER_PROJECT_AUDIT.md](file:///g:/ssc-cgl/docs/engineering/MASTER_PROJECT_AUDIT.md)
- **Product Transformation Audit & Proposal (Phase A):** [PHASE_A_PRODUCT_AUDIT_AND_REDESIGN_PROPOSAL.md](file:///g:/ssc-cgl/docs/engineering/PHASE_A_PRODUCT_AUDIT_AND_REDESIGN_PROPOSAL.md)
- **Feature Matrix (9-Point Documentation):** [FEATURE_MATRIX.md](file:///g:/ssc-cgl/docs/engineering/FEATURE_MATRIX.md)
- **Architecture Decisions (ADR):** [ARCHITECTURE_DECISIONS.md](file:///g:/ssc-cgl/docs/engineering/ARCHITECTURE_DECISIONS.md)
- **Firebase Migration & Rollback Plan:** [FIREBASE_SECURITY_MIGRATION.md](file:///g:/ssc-cgl/docs/engineering/FIREBASE_SECURITY_MIGRATION.md)
- **Bug Register:** [BUG_REGISTER.md](file:///g:/ssc-cgl/docs/engineering/BUG_REGISTER.md)
- **Changelog:** [CHANGELOG.md](file:///g:/ssc-cgl/CHANGELOG.md)
- **System Blueprint (v2.5.0 baseline, flagged conflicting in Phase 0):** [SYSTEM_BLUEPRINT.md](file:///g:/ssc-cgl/SYSTEM_BLUEPRINT.md)
- **Firestore Rules (Active vs Draft):** [firestore.rules](file:///g:/ssc-cgl/firestore.rules) | [DRAFT_firestore.rules](file:///g:/ssc-cgl/DRAFT_firestore.rules)
- **Dev Studio Brain Utility:** [projectBrain.ts](file:///g:/ssc-cgl/src/utils/projectBrain.ts)

---

## 2. Project Architecture & Technology Stack

- **Frontend SPA:** React `19.0.1`, TypeScript `7.0.2`, Vite `8.3.8`, Tailwind CSS `v4.3.3`, `lucide-react`, `motion`, `pdfjs-dist` (`6.5.438`). Hash routing (`#/`, `#/om`, `#/dest-simulator`) via [appRoutes.ts](file:///g:/ssc-cgl/src/utils/appRoutes.ts) + [404.html](file:///g:/ssc-cgl/public/404.html) for `/SSC-CGL/`. Network-direct delivery with zero permanent Service Worker.
- **Full-Stack Gateway:** Node `>=22`, Express `5.3.0`, WebSocket (`ws` `8.23.0`) in [server.ts](file:///g:/ssc-cgl/server.ts), [githubGatewayStore.ts](file:///g:/ssc-cgl/server/githubGatewayStore.ts), and [groupRoomHub.ts](file:///g:/ssc-cgl/server/groupRoomHub.ts).
- **Cloud Database (Actual Primary):** Firebase Cloud Firestore (`total-reflector-plkqp` / `ai-studio-b4ce5a3e-d757-414c-a8c3-2f1ce12c647c`) via [firebase.ts](file:///g:/ssc-cgl/src/lib/firebase.ts) and [firestoreService.ts](file:///g:/ssc-cgl/src/lib/firestoreService.ts).
- **Local Fallback & Offline Cache:** `localStorage` (`getcgl_local_db_v1`) via [localFallbackStore.ts](file:///g:/ssc-cgl/src/utils/localFallbackStore.ts) and IndexedDB via [indexedDbStore.ts](file:///g:/ssc-cgl/src/utils/indexedDbStore.ts).
- **Repository Storage Gateway (`private-data/v1/`):** Used in runtime for Syllabus catalog, notes, student syllabus progress, and Group Mock rooms via [repositoryDataAdapter.ts](file:///g:/ssc-cgl/src/storage/repositoryDataAdapter.ts) -> `.private-data-local/` (local FS fallback) or GitHub Contents API (`GITHUB_STORAGE_TOKEN`).

---

## 3. Feature Inventory Summary

See Section 3 of [MASTER_PROJECT_AUDIT.md](file:///g:/ssc-cgl/docs/engineering/MASTER_PROJECT_AUDIT.md) for the full module-by-module breakdown across Auth, Student Dashboard, Syllabus & Topic Tracker (135 active micro-topics / 12 groups), TCS iON CBT Engine, Group Mock Tests, Revision Vault, DEST & Computer Simulator, AI Client/Proxy, and Admin Control Center.

---

## 4. Database Structure & API Architecture

- **Firestore Collections (`firestoreService.ts`):** `settings/adminCredentials`, `settings/scoring`, `settings/platformConfig`, `vipInvites`, `students`, `students/{uid}/revisionVault`, `students/{uid}/testDrafts`, `leaderboard`, `xpLedger`, `tasks`, `progressBackups`, `questions`, `corrected_questions_bank`, `tests`, `attempts`, `attempts/{attemptId}/responses`, `supportTickets`, `reportedQueries`, `presence`, `proctorRooms/{uid}/candidates`, `sessionLogs`, `groupRooms`.
- **Gateway HTTP & WebSocket Endpoints (`server.ts`):**
  - `GET /api/health`
  - `POST /api/auth/session`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `POST /api/auth/revoke-user`
  - `GET /api/ai/status`, `POST /api/ai/chat` (strict system-slot at index 0 + per-user rate limit)
  - `GET /api/repo/doc`, `PUT /api/repo/doc`, `POST /api/repo/migration/preview`, `POST /api/repo/migration/import`, `POST /api/admin/hard-cleanup`
  - `POST /api/groups/guest-join`, `GET /api/groups`, `GET /api/admin/groups`, `POST /api/groups/cleanup`, `POST /api/groups`, `GET /api/groups/:roomId`, `POST /api/groups/:roomId/join`, `POST /api/groups/:roomId/ready`, `POST /api/groups/:roomId/start`, `POST /api/groups/:roomId/submit`, `POST /api/groups/:roomId/cancel`
  - `WS /ws/groups` (first-frame `{ type: 'auth', token, roomId }` authentication; `?token=` query string rejected with HTTP 400; `Origin` checked)

---

## 5. Authentication Model & Security Policies

- **Gateway Authentication (`POST /api/auth/session`, `POST /api/auth/refresh`):** Server verifies every student and admin session via `verifyGatewayCredentials` using PBKDF2-HMAC-SHA256 / legacy salted hash (`private-data/v1/auth/admin.json`, `private-data/v1/auth/invites.json`, optional `ADMIN_GATEWAY_SECRET`), optional Firestore REST lookup (transitional), or verified Firebase ID tokens (`accounts:lookup` + `admins/{authUid}` / `authIdentities/{authUid}`). Tokens expire in 2 hours and support authenticated renewal (`POST /api/auth/refresh`) for non-guest sessions plus UID-scoped revocation.
- **Backward-Compatible Hybrid Auth (`AuthGateway.tsx`, `firebaseAuthBridge.ts`, `authIdentityMapper.ts`):** Existing Login ID + Password accounts retain their canonical immutable student UIDs (`vipInvites.id`); Linked Firebase Google / Email sign-in is optionally available on Student and `/om` Admin screens to issue a `firebaseIdToken` backed by `admins/{authUid}` and `authIdentities/{authUid}`.
- **Group Exam Anti-Leak (`groupRoomHub.ts`, `TcsIonTestEngine.tsx`, `GroupResultReviewView.tsx`):** Server redacts `correctIndex: -1` and strips `explanationEn`, `explanationHi`, and `shortTrick` from REST and WebSocket payloads for participants until permitted reveal (room `'completed'`, or participant submitted in `'challenge'` mode; `admin` audit views remain full). Group scoring uses server-side `room.config` + `DEFAULT_SCORING_CONFIG` exclusively.
- **Draft Firestore Rules (`DRAFT_firestore.rules`):** Hardcoded admin email removed; `isNonAnonymousUser()` excludes anonymous guest accounts from all non-group collections; `settings/adminCredentials` client reads blocked (`allow list: if false` / `get` restricted to `scoring`/`platformConfig`); student `supportTickets` updates scoped to `resolutionAcked`/`updatedAt`; tightened `leaderboard` & `xpLedger` bounds; aligned V2 `Question`, `MockTest`, `TestAttempt`, `TestDraft` fields. **Not deployed yet** (requires Firebase Auth migration & live Firebase Emulator verification in an environment with Firebase CLI + Java).
- **Non-Negotiable Invariants:** Preserve canonical student UIDs (`damini_01`, `damini_888`, `demo_123`, etc.); never derive permanent UIDs from mutable login IDs; never expose secrets in Vite frontend assets or `public/`/`dist/`; never deploy unverified builds or push directly to `main`.

---

## 6. AI Integrations, Exam Engine & Question Bank Architecture

- **AI Client (`src/lib/aiClient.ts` + `/api/ai/chat`):** Supports Groq (server `.env` proxy) plus browser-configurable Groq, OpenAI, Google Gemini, OpenRouter, Together, and Custom OpenAI-compatible endpoints via `AiKeySettingsModal.tsx`.
- **Exam Scoring (`src/utils/examEngine.ts`):** Single authoritative `calculateTestOutcome` (`+2/-0.5` Tier-I, `+3/-1` Tier-II, `>80%` completion rule, wall-clock deadline anchoring via `examTimer.ts`, deterministic `attemptId` & `xpLedgerId`).
- **Question Banks:** `120` starter questions (`src/data/ssc*.ts`) + `26` static GK PYQs (`src/data/gkBank.json`). Currently `0%` of built-in questions carry 3-ID (`subjectId`, `subSectionId`, `microTopicId`) or `verificationStatus` fields.

---

## 7. Deployment Process

- **Production Target:** `https://koshti-ji.github.io/SSC-CGL/` (`BASE_PATH=/SSC-CGL/`).
- **CI Workflows (`.github/workflows/`):** `health-check.yml`, `dev-task-verify.yml`, `app-control.yml` (all block `main` & `master`).
- **Legacy SW Cleanup:** `scripts/build-sw-cleanup.mjs` & `scripts/deploy-sw-cleanup.mjs` (dry-run by default; requires explicit owner approval for `--publish`).
- **Privacy Gate:** `scripts/check-public-privacy.mjs` scans `public/` and `dist/` on every `npm run build`.

---

## 8. Bug & Decision Tracking

### Completed Fixes (Phase 1 — Stability, Bugs & Data Integrity)
- **FIX-001:** Fixed Windows `tsx server.ts` startup check in [server.ts](file:///g:/ssc-cgl/server.ts) (`fileURLToPath` + case-insensitive Windows path comparison).
- **FIX-002:** Loaded `.env` automatically in [server.ts](file:///g:/ssc-cgl/server.ts) (`process.loadEnvFile`), forwarded `jsonMode`, fixed `getcgl_repo_gateway_session_v1` token key mismatch in [aiClient.ts](file:///g:/ssc-cgl/src/lib/aiClient.ts), added Gemini preset, and exposed `AI Key` modal entry across Login, Student, Chat, and Admin UIs.
- **FIX-003:** Fixed Windows `spawnSync` test runner in [run-all-tests.mjs](file:///g:/ssc-cgl/scripts/run-all-tests.mjs) to invoke `node_modules/tsx/dist/cli.mjs` via `process.execPath`.
- **FIX-004 (BUG-260-01):** Fixed `getcgl_repo_cache_v1_*` startup wipe in [dataReplacementPolicy.ts](file:///g:/ssc-cgl/src/utils/dataReplacementPolicy.ts) & [repositoryDataAdapter.ts](file:///g:/ssc-cgl/src/storage/repositoryDataAdapter.ts) (with regression test).
- **FIX-005 (BUG-260-02):** Aligned offline `test`/`attempt` replay payloads in [firestoreService.ts](file:///g:/ssc-cgl/src/lib/firestoreService.ts) with Firestore `hasOnly` rules and gated quota clear on `force: true`.
- **FIX-006 (BUG-260-03 & BUG-260-07):** Connected `canonical-tags.json` load/apply/undo across [AdminSyllabusManagerPanel.tsx](file:///g:/ssc-cgl/src/components/AdminSyllabusManagerPanel.tsx) & [firestoreService.ts](file:///g:/ssc-cgl/src/lib/firestoreService.ts), added `gkBank.json` to `subscribeQuestions`, and wired `notes` + `groupRooms` into `GlobalSearchModal`.
- **FIX-007 (BUG-260-04):** Added `subscribeStudentInvite(uid)` in [firestoreService.ts](file:///g:/ssc-cgl/src/lib/firestoreService.ts) & [useLiveDataSync.ts](file:///g:/ssc-cgl/src/hooks/useLiveDataSync.ts) to activate live student session invalidation.
- **FIX-008 (BUG-260-06):** Implemented `sectionDurationsSec` (`40m English + 20m GA` for Tier-II Section-II) across [exam.ts](file:///g:/ssc-cgl/src/types/exam.ts), [firestoreService.ts](file:///g:/ssc-cgl/src/lib/firestoreService.ts), [TcsIonTestEngine.tsx](file:///g:/ssc-cgl/src/components/TcsIonTestEngine.tsx), and fixed `100 Minutes` display in [StudentDashboard.tsx](file:///g:/ssc-cgl/src/components/StudentDashboard.tsx).
- **FIX-009 (BUG-260-08):** Persisted `ready` state in [groupRoomHub.ts](file:///g:/ssc-cgl/server/groupRoomHub.ts), added `Array.isArray` `400` validation in [server.ts](file:///g:/ssc-cgl/server.ts) (with regression test), synced initial drafts in [AdminControlCenter.tsx](file:///g:/ssc-cgl/src/components/AdminControlCenter.tsx) & [AdminUserManagementTab.tsx](file:///g:/ssc-cgl/src/components/AdminUserManagementTab.tsx), and made `npm run clean` cross-platform in [package.json](file:///g:/ssc-cgl/package.json).

### Completed Fixes (Phase 2 — Security & Authentication)
- **FIX-010 (BUG-260-05 & Auth Spoofing):** Hardened `POST /api/auth/session` via `verifyGatewayCredentials` ([githubGatewayStore.ts](file:///g:/ssc-cgl/server/githubGatewayStore.ts)), added `POST /api/auth/refresh` ([server.ts](file:///g:/ssc-cgl/server.ts)), synced hashed credentials from [firestoreService.ts](file:///g:/ssc-cgl/src/lib/firestoreService.ts) via [repositoryDataAdapter.ts](file:///g:/ssc-cgl/src/storage/repositoryDataAdapter.ts), and wired backward-compatible Firebase ID token proof across [AuthGateway.tsx](file:///g:/ssc-cgl/src/components/AuthGateway.tsx), [firebaseAuthBridge.ts](file:///g:/ssc-cgl/src/lib/firebaseAuthBridge.ts), and [App.tsx](file:///g:/ssc-cgl/src/App.tsx).
- **FIX-011 (BUG-260-09a Group Exam Answer Leak):** Added viewer-aware `sanitizeRoomForViewer` in [groupRoomHub.ts](file:///g:/ssc-cgl/server/groupRoomHub.ts), server-authoritative group scoring (`server.ts`), and server-first submission/pending-reveal UI in [TcsIonTestEngine.tsx](file:///g:/ssc-cgl/src/components/TcsIonTestEngine.tsx) & [GroupResultReviewView.tsx](file:///g:/ssc-cgl/src/components/GroupResultReviewView.tsx).
- **FIX-012 (WS & HTTP Hardening):** Removed `?token=` from WebSocket URLs (`groupTestClient.ts` / `server.ts` first-frame `{ type: 'auth', token, roomId }` + `Origin` check), added `X-Frame-Options: DENY`, `CSP`, strict CORS, `/api/ai/chat` + `/api/repo/doc` rate limits, and explicit HTTP `400` rejection for misplaced `system` chat messages.
- **FIX-013 (`DRAFT_firestore.rules` Hardening):** Removed hardcoded admin email (`omkoshti8@gmail.com`), scoped non-group collections with `isNonAnonymousUser()`, blocked client reads of `settings/adminCredentials`, restricted student `supportTickets` updates, tightened `leaderboard`/`xpLedger` bounds, and aligned V2 schema validators (linted cleanly; NOT deployed pending Firebase Auth migration + live emulator run).

### Remaining Open Bugs (Scheduled for Phase 3–10)
| Bug ID | Root Cause | Affected Files | Impact | Target Phase |
|---|---|---|---|---|
| **BUG-260-09b** | Production `firestore.rules` still open (`allow read, write: if true` pattern) until `DRAFT_firestore.rules` is tested on live Firebase Emulator and deployed with Firebase Auth user provisioning | `firestore.rules`, `DRAFT_firestore.rules` | Cloud Firestore remains unauthenticated on production Firebase until owner-approved deployment | Production Cutover Gate |
| **BUG-260-10** | `useStudentActivityTracker` 1s state tick in `AppWorkspace` re-renders full tree every second | `src/App.tsx`, `src/hooks/useStudentActivityTracker.ts` | Continuous UI re-renders during study and exams | Phase 10 |

### Pending Roadmap Phases
- **Approval Gate:** Review Phase 2 Security Report before any production `DRAFT_firestore.rules` cutover or Firebase Auth user provisioning.
- **Phase 3–12:** Architecture Simplification -> Syllabus & Study -> AI Engine -> CBT Exam Engine -> Question Bank & Revision -> Admin Panel -> UI/UX -> Performance -> Final QA -> Release Preparation.

---

## 9. Agent Responsibilities (Coordination Model)

- **Project Architect:** Coordinates phase gates, architecture decisions, and `PROJECT_BRAIN.md` updates.
- **Senior React/TS, Firebase, AI, SSC Domain, Exam Engine, UI/UX, Performance, DevOps, Documentation Engineers:** Domain-scoped implementation within non-conflicting file boundaries.
- **QA Automation & Security Engineers:** Independent verification of critical changes (`tsc --noEmit`, `npm test`, `privacy:check`, rules & auth audits).

---

## 10. Baseline & Verification Results (Phase 2 + Firebase Prep)

- `npm run lint` (`tsc --noEmit`): Passed (`0` errors, including [tests/firestore.rules.test.ts](file:///g:/ssc-cgl/tests/firestore.rules.test.ts)).
- `npx eslint firestore.rules DRAFT_firestore.rules`: Passed (`0` errors/warnings).
- `npm test` (inside current Windows sandbox): **240 / 242 passed** (2 loopback `127.0.0.1` HTTP+WS tests hit `EACCES` inside sandbox; outside sandbox prior run passed **242 / 242** before `tests/firestore.rules.test.ts` prep).
- **Firebase CLI, Java & Emulator Prep:**
  - Microsoft OpenJDK 21 (`21.0.13.1` LTS at `C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot\bin\java.exe`) installed.
  - Firebase CLI `15.37.0` cached locally + `@firebase/rules-unit-testing@^6.0.0` installed + [firebase.json](file:///g:/ssc-cgl/firebase.json) / [.firebaserc](file:///g:/ssc-cgl/.firebaserc) configured for `total-reflector-plkqp` (`ai-studio-b4ce5a3e-d757-414c-a8c3-2f1ce12c647c`).
  - **Blocked on Emulator JAR Execution in Sandbox:** `firebase setup:emulators:firestore` could not download `cloud-firestore-emulator-v1.22.0.jar` from `storage.googleapis.com` because outbound network is disabled inside the Windows sandbox (`BypassSandbox` unavailable). Live execution of `npm run test:rules` requires downloading the emulator JAR once in an unsandboxed shell.
