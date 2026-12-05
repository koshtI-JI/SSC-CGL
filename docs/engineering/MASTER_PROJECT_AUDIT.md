# Path to CGL — Master Project Audit (Phase 0 Baseline)

**Audit Date:** 2026-12-03  
**Workspace Audited:** `g:\ssc-cgl`  
**Production Target:** `https://koshti-ji.github.io/SSC-CGL/` (not modified or deployed during audit)  
**Audit Scope:** Full read-only inspection of source code, configuration, Express/WebSocket server, Firebase/Firestore rules & services, AI integrations, exam engines, syllabus & question banks, UI/UX, scripts, CI/CD workflows, `.backups/`, and all existing documentation.

> [!IMPORTANT]
> **Reality Check:** Executable source code reveals an active **v2.6.0-era hybrid architecture** (`server.ts` reports `2.6.0` on `/api/health`, `syllabusTaxonomy.ts` is at `2.6.0-ssc-cgl-2026`, `package.json` / `app-control.json` remain `2.5.0`). **Firebase Firestore + `localStorage`/IndexedDB** is still the primary runtime database for almost all application entities, while the **Private GitHub Repository Gateway** (`/api/repo/*`) is used only for syllabus catalog, syllabus notes, student micro-topic progress, and Group Mock rooms. Several architecture and engineering docs describe a full GitHub-repo migration or older PWA setups that do not match actual runtime code.

---

## 1. Current Architecture

Path to CGL currently runs as a **split hybrid full-stack / static-fallback architecture**:

```mermaid
flowchart TB
  subgraph Client["React 19 + TypeScript + Vite 8 SPA"]
    App["src/App.tsx (Session, Routing, Proctoring)"]
    FSvc["src/lib/firestoreService.ts (7,382 lines)"]
    RepoAdp["src/storage/repositoryDataAdapter.ts"]
    GroupCli["src/storage/groupTestClient.ts"]
    AiCli["src/lib/aiClient.ts (2,398 lines)"]
    LocalFS["localFallbackStore (localStorage) + indexedDbStore (IDB)"]
  end

  subgraph Firebase["Firebase Project: total-reflector-plkqp"]
    Firestore[("Cloud Firestore\n(Primary Store: users, invites, Qs, tests, attempts, vault, tickets, proctor)")]
  end

  subgraph Gateway["Express 5 + WS Server (server.ts :3000)"]
    AuthAPI["/api/auth/* (HMAC-SHA256 Sessions)"]
    RepoAPI["/api/repo/doc (GithubGatewayStore)"]
    GroupAPI["/api/groups/* + /ws/groups (GroupRoomHub)"]
    AiProxy["/api/ai/chat + /api/ai/status"]
    GHStore["GithubGatewayStore -> GitHub Contents API OR .private-data-local/"]
  end

  App --> FSvc
  FSvc --> Firestore
  FSvc --> LocalFS
  App --> RepoAdp
  RepoAdp -->|Syllabus catalog/notes/progress| RepoAPI
  RepoAdp -->|Fallback cache| LocalFS
  GroupCli -->|Live rooms & async challenges| GroupAPI
  FSvc -->|Redundant mirror: groupRooms| Firestore
  RepoAPI --> GHStore
  GroupAPI --> GHStore
  AiCli -->|No browser key| AiProxy
  AiCli -->|Browser localStorage or VITE_* key| ExtLLM["External LLM (Groq/OpenAI/Gemini/OpenRouter/Together/Custom)"]
```

### Verified Runtime Stack
- **Frontend:** React `19.0.1`, TypeScript `7.0.2`, Vite `8.3.8`, Tailwind CSS `v4.3.3` (`@tailwindcss/vite`), `lucide-react`, `motion`, `pdfjs-dist` (`6.5.438`).
- **Backend Gateway:** Node `>=22` (`v26.13.1` locally), Express `5.3.0`, `ws` `8.23.0`, `tsx` `4.21.0`.
- **Cloud Database / Auth SDK:** `firebase` `13.3.0` (`firebase-applet-config.json` -> database `ai-studio-b4ce5a3e-d757-414c-a8c3-2f1ce12c647c`).
- **Delivery Model:** Network-direct SPA with zero permanent Service Worker (`VitePWA` and `sw.ts` removed). Hash-based routing (`#/`, `#/om`, `#/dest-simulator`) via `src/utils/appRoutes.ts` + `public/404.html` redirector for GitHub Pages (`/SSC-CGL/`).

---

## 2. Architectural Contradictions & Documentation Audit

Multiple documentation packs exist from different project baselines (`v2.4.0`, `v2.5.0`, `v2.6.0`). Below are the verified contradictions against executable code:

| Area | What Documentation Claims | What Actual Code Does |
|---|---|---|
| **Primary Database** | `SYSTEM_BLUEPRINT.md`, `README.md`, `docs/architecture/*` portray `private-data/v1/` via `/api/repo/doc` as storing all domain data (`users/`, `attempts`, `questions`, `audit-log`). | `src/lib/firestoreService.ts` + Cloud Firestore + `localStorage`/`IndexedDB` store students, admin credentials, invites, questions, tests, attempts, revision vault, leaderboard, XP ledger, tasks, tickets, reported queries, and proctoring. `repositorySyncService` only stores `syllabus/catalog.json`, `syllabus/notes/index.json`, `students/{uid}/syllabus-progress.json`, and write-only `questions/canonical-tags.json`. |
| **Repository Data Paths & API Routes** | `docs/architecture/*` cites `private-data/v1/users/<uid>/...`, `catalog/*`, `groups/rooms/*`, `/api/auth/admin`, `/api/groups/:code/join`; `docs/renovation/MASTER_FEATURE_INVENTORY.md` cites `/api/storage/*`, `/api/group/*`, `/ws/group-room`. | `src/storage/repositorySchemas.ts` allows `students/<uid>/...`, `syllabus/catalog.json`, `syllabus/notes/*`, `groups/<roomId>.json`. Actual `server.ts` routes are `/api/auth/session`, `/api/repo/doc`, `/api/groups/*`, `/api/admin/groups`, `/ws/groups`. |
| **Adapter Naming** | `src/storage/repositoryDataAdapter.ts` exports `LocalIndexedDbAdapter`. | `LocalIndexedDbAdapter` actually reads and writes `localStorage` (`getcgl_repo_cache_v1_*`), not IndexedDB. |
| **Version Drift** | `package.json`, `README.md`, `public/app-control.json`, `appVersion.ts` = `2.5.0`; `.github/workflows/app-control.yml` defaults to `2.4.0`; `docs/renovation/*` = `2.6.0`. | `server.ts` `/api/health` returns `2.6.0` (while startup log prints `v2.5.0`); `syllabusTaxonomy.ts` version is `2.6.0-ssc-cgl-2026`. |
| **PWA / Service Worker** | Older `docs/engineering/*` (`ARCHITECTURE_AUDIT.md`, `PWA_UPDATE_STRATEGY.md`, `PWA_TEST_REPORT.md`) describe active `vite-plugin-pwa`, `src/sw.ts`, `manifest.webmanifest`. | Completely removed from `vite.config.ts`, `package.json`, and `src/` (only `legacySwCleanup.ts`, `build-sw-cleanup.mjs`, and unused `src/hooks/usePWAInstall.ts` + `public/pwa-*.png` icons remain). |
| **DEST Route & Group Deep Link** | `docs/renovation/MASTER_ARCHITECTURE_MAP.md`, `MASTER_FEATURE_INVENTORY.md`, `FEATURE_PRESERVATION_MATRIX.md`, `SSC_CGL_2026_VALIDATION.md` cite `/dest` and `?join=CODE`. | `src/utils/appRoutes.ts` and `public/404.html` only handle `/dest-simulator`; `src/utils/groupTestEngine.ts` parses `?groupRoom=CODE`. |
| **Syllabus Counts** | `README.md`, `SYSTEM_BLUEPRINT.md`, `CHANGELOG.md`, `docs/architecture/SYLLABUS_TRACKER_ARCHITECTURE.md` cite `118` micro-topics across `9` groups. | `src/utils/syllabusTaxonomy.ts` actually contains **135 active micro-topics across 12 subject groups** (includes Tier-II Computer, Statistics, Finance & Economics). |
| **Firebase Auth UI** | `docs/user/STUDENT_GUIDE.md` & `docs/engineering/SECURITY_REMAINING_ISSUES.md` describe Google / Email-Password Firebase Auth buttons in `AuthGateway.tsx`. | `src/lib/firebaseAuthBridge.ts` sign-in functions have **0 callers**; `AuthGateway.tsx` only renders ID+Password and One-Time Guest forms (`auth.currentUser` is always `null`). |
| **Firestore Rules Spec** | `security_spec.md` describes `DRAFT_firestore.rules` invariants (`request.auth`, `allow delete: if false`). | Live `firestore.rules` (963 lines) has **zero `request.auth` checks** and allows unauthenticated reads/writes/deletes across collections. |
| **Workspace Git & `.backups`** | Several `docs/engineering/*` files reference local `.git`, branch `repair/path-to-cgl`, `reports/`, and `/tmp/path-to-cgl-backups/`. | `g:\ssc-cgl` has no `.git` directory or `reports/`; `.backups/pre-renovation-baseline/` holds 183 files (and omits `server.ts`). |

### Documentation Classification Table

| Documentation Set | Classification | Notes / Evidence |
|---|---|---|
| `docs/renovation/` (except items below) | **Current and verified** *(minor path caveats)* | Matches v2.6.0 codebase (`DesignPrimitives.tsx`, `tier1Engine`, `tier2Engine`, `AdminQuestionBankPanel`, `AdminGroupExamHistoryPanel`). Caveat: several files cite `/dest` instead of `/dest-simulator`. |
| `docs/renovation/MASTER_ARCHITECTURE_MAP.md`, `MASTER_FEATURE_INVENTORY.md` | **Conflicting** | Reflects v2.6.0 UI accurately in part, but cites non-existent `/dest`, `?join=`, `/api/storage/*`, `/api/group/*`, `/ws/group-room`. |
| `docs/renovation/FINAL_TEST_REPORT.md` | **Unverified** | Point-in-time report claiming `242/242` tests & Playwright pass; must be superseded by fresh Phase 0–12 test logs. |
| `docs/user/EXAM_ENGINE_GUIDE.md`, `GROUP_MOCK_TEST_GUIDE.md`, `DEST_AND_COMPUTER_KNOWLEDGE_GUIDE.md` | **Current and verified** *(v2.5.0 label)* | Workflows match `TcsIonTestEngine`, `GroupMockTestPanel`, and `DestComputerSimulator`. |
| `docs/user/GETTING_STARTED.md`, `STUDENT_GUIDE.md`, `ADMIN_GUIDE.md`, `SYLLABUS_TRACKER_GUIDE.md`, `REVISION_AND_PROGRESS_GUIDE.md` | **Superseded / Conflicting** | References Firebase sign-in UI (unused), `118` topics (actual `135`), `users/<uid>/` repo paths, and misses v2.6.0 Admin tabs. |
| `README.md`, `SYSTEM_BLUEPRINT.md`, `CHANGELOG.md` | **Superseded / Conflicting** | Frozen at v2.5.0; omits active Firestore primary usage and v2.6.0 features/topics (`135`). |
| `security_spec.md`, `walkthrough.md` | **Conflicting** | `security_spec.md` describes `DRAFT_firestore.rules` rather than active `firestore.rules`; `walkthrough.md` accurately describes SEC-01..SEC-06 hardening in `server.ts`. |
| `docs/architecture/*` (all 12 files) | **Superseded & Conflicting** | Describes idealized v2.5.0 GitHub-only repo paths (`users/`, `catalog/`, `groups/rooms/`), wrong API routes, `118` topics, and omits Firestore. |
| `docs/engineering/` (SW removal & privacy reports: `SERVICE_WORKER_REMOVAL_REPORT.md`, `REPOSITORY_CLEANUP_REPORT.md`, `PWA_CLEANUP_MIGRATION_REPORT.md`, `PWA_MIGRATION_LIMITATIONS.md`, `DEPLOYMENT_MIGRATION_GUIDE.md`, `GITHUB_PAGES_404_TEST_REPORT.md`, `PUBLIC_ASSET_PRIVACY_AUDIT.md`) | **Historical** *(mechanics active)* | Point-in-time v2.4.0 migration logs whose scripts (`legacySwCleanup.ts`, `check-public-privacy.mjs`, `deploy-sw-cleanup.mjs`, `404.html`) remain active. |
| `docs/engineering/` (remaining 30+ audit/PWA/repair files) | **Historical / Superseded** | Pre-v2.5/v2.6 reports from `/app/applet` (`repair/path-to-cgl`) with stale test counts (`114`–`220`) and superseded `VitePWA` / `VITE_GROQ_API_KEY` assumptions. |

---

## 3. Complete Feature Inventory

| Domain | Modules & Files | Status |
|---|---|---|
| **Auth & Session Gateway** | `AuthGateway.tsx`, `firestoreService.ts`, `passwordHash.ts`, `server.ts`, `githubGatewayStore.ts` | Partial (ID+Password works; gateway admin auth broken in prod; Firebase Auth bridge unused; student live-invalidation dead) |
| **Student Dashboard** | `StudentDashboard.tsx` (2,887 lines), `AspirantCoachCard.tsx`, `ProgressChartPanel.tsx`, `LeaderboardPanel.tsx`, `StudentProfilePanel.tsx`, `EditProfileModal.tsx`, `NotificationBell.tsx` | Working (UI heavy/monolithic; some missing dark mode classes) |
| **Syllabus & Topic Tracker** | `SyllabusTrackerPanel.tsx`, `TopicActionModal.tsx`, `syllabusTaxonomy.ts`, `syllabusCatalog.ts`, `microTopicFilter.ts`, `safeMarkdown.ts` | Partial (135-topic EN/HI explorer & strict 3-ID filter work; 0% built-in starter questions tagged; bulk tags disconnected) |
| **CBT Exam Engine (Tier-I & Tier-II)** | `TcsIonTestEngine.tsx` (3,190 lines), `examEngine.ts`, `tier1Engine.ts`, `tier2Engine.ts`, `cutoffEvaluator.ts`, `examTimer.ts`, `ExamCalculator.tsx`, `ExamRoughPadModal.tsx`, `PrintableReportModal.tsx` | Working with bugs (Tier-I & scoring solid; Tier-II Section-II timer & `compact_100` label mismatches; calculator hidden `<1024px`) |
| **Group Mock Tests & Guest Mode** | `GroupMockTestPanel.tsx`, `GuestGroupExamShell.tsx`, `GroupResultReviewView.tsx`, `groupTestEngine.ts`, `groupTestClient.ts`, `server/groupRoomHub.ts`, `groupRoomFirestore.ts` | Partial (WS sync + anti-duplicate submit work; `lockedQuestions` leaks `correctIndex`; unverified Qs allowed; ready state not persisted) |
| **Revision Vault & Analytics** | `RevisionVault.tsx`, `CompletedTestsPanel.tsx`, `PendingTestsPanel.tsx`, `QuestionTimeGraph.tsx`, `studentAnalyticsEngine.ts`, `revisionHistory.ts`, `studyCoach.ts` | Partial (Vault + adaptive mocks work; adaptive fallback leaks out-of-topic Qs; admin corrections overwrite in-place with no version history) |
| **DEST & Computer Knowledge** | `DestComputerSimulator.tsx`, `destSimulator.ts`, `destHistoryStore.ts` | Working (15m/2000-keystroke DEST + 20-Q Computer quiz; only 2 passages; localStorage-only history) |
| **AI Integrations** | `aiClient.ts` (2,398 lines), `AiKeySettingsModal.tsx`, `FloatingSupportChatWidget.tsx`, `server.ts` (`/api/ai/*`) | Partial (Server `.env` proxy & multi-provider UI now fixed; lacks usage/cost ledger, schema validation on daily pack, dynamic topic discovery) |
| **Admin Control Center** | `AdminControlCenter.tsx` (2,475 lines), `AdminUserManagementTab.tsx`, `AdminQuestionBankPanel.tsx`, `AdminSyllabusManagerPanel.tsx`, `AdminCohortProgressSection.tsx`, `AdminLiveProctorPanel.tsx`, `AdminGroupExamHistoryPanel.tsx`, `AdminAppControlPanel.tsx`, `DynamicSettingsManagerPanel.tsx`, `WipeQuestionsModal.tsx` | Partial (Many tools work; bulk tagging orphaned; proctoring relies on open Firestore rules; stale initial state bugs) |
| **PDF & Bulk Ingestion** | `AdminPdfIngestor.tsx`, `PdfQuestionExtractor.tsx`, `bulkParser.ts`, `pdfIngestor.ts`, `pdfQuestionExtractor.ts` | Partial (Parses JSON/CSV/PDF; omits `verificationStatus` & 3-ID tags; dual PDF modules bundle 1.71 MB) |
| **Admin Dev Studio & Code Editor** | `AdminDevStudioAssistant.tsx`, `LiveCodeEditorPanel.tsx`, `aiDevOrchestrator.ts`, `githubCodeEditor.ts`, `projectBrain.ts` | Partial (Local workflow simulation + direct GitHub file editor; tab switch wipes PAT; no real PR/branch API) |
| **Remote App Control & Cleanup** | `useRemoteControl.ts`, `RemoteControlScreen.tsx`, `MaintenanceApp.tsx`, `legacySwCleanup.ts`, `scripts/deploy-sw-cleanup.mjs` | Working (Safe SW cleanup + `app-control.json` kill-switch) |

---

## 4. Existing Working Features

1. **Deterministic Exam Scoring & Anti-Duplicate Submissions (`examEngine.ts`, `examTimer.ts`, `TcsIonTestEngine.tsx`, `groupTestEngine.ts`)**: `+2/-0.5` (Tier-I), `+3/-1` (Tier-II), `>80%` completion gate, wall-clock deadline anchoring (`500ms` tick), deterministic `attemptId` & `xpLedgerId`, `submitLockRef` + HTTP `409` duplicate prevention in `GroupRoomHub`.
2. **Strict 3-ID Micro-Topic Filtering & Rollup (`microTopicFilter.ts`)**: `matchesExactMicroTopic` enforces `subjectId && subSectionId && microTopicId` without parent/sibling fallback; Study ("Mark as Read") and Mastery (`>=2` attempts, `>=80%` best accuracy) are tracked as separate states.
3. **XSS-Safe Markdown & PDF Validation (`safeMarkdown.ts`)**: Sanitizes note content and validates external/uploaded PDF URLs.
4. **Tier-I Assembly (`tier1Engine.ts`)**: Exact 100-question (`25×4`) assembly in `reasoning -> ga -> quant -> english` order while excluding unverified AI / rejected questions.
5. **DEST Typing Simulator & Computer Knowledge Module (`DestComputerSimulator.tsx`, `destSimulator.ts`)**: 15-minute 2000-keystroke evaluation (`error <= 5%`) and 20-Q Computer quiz (`+3/-1`, `>=30%`), persisted in `localStorage` without polluting Firestore `/attempts`.
6. **Legacy Service Worker Cleanup & Privacy Gate (`legacySwCleanup.ts`, `scripts/check-public-privacy.mjs`, `scripts/deploy-sw-cleanup.mjs`)**: Verified zero-SW `dist/` builds and automated secret/PII scanning of `public/` and `dist/`.
7. **Server `.env` Loading, Multi-Provider AI Key UI & Windows Test Runner (Verified in Session)**: `server.ts` loads `.env` (`GROQ_API_KEY`), supports `jsonMode`, `AiKeySettingsModal` is accessible from Login/Student/Admin/AI Chat with Groq/OpenAI/Gemini/OpenRouter/Together/Custom presets, and `npm test` runs all 47 test files cleanly on Windows.

---

## 5. Partially Working Features

1. **Syllabus Tracker + Micro-Topic Testing (`SyllabusTrackerPanel.tsx`, `TopicActionModal.tsx`)**: Engine works, but all 146 built-in questions (`120` starter + `26` static GK) lack `subjectId`/`subSectionId`/`microTopicId` tags, returning `0` built-in questions per micro-topic until tagged.
2. **Tier-II Mock Engine (`tier2Engine.ts`, `firestoreService.ts:4505-4570`)**: Engine specs are accurate, but `createTier2FullMock` hardcodes `30m` per module for Section-II instead of `40m English + 20m GA`, starter English bank has only 30 Qs (15 short of 45), Computer/Statistics/Finance banks have `0` Qs in `src/data/*`, and `firestore.rules` blocks `>100` question IDs (`official_2026_paper1_merit` is 130 Qs).
3. **Offline Sync & Replay (`firestoreService.ts`, `repositoryDataAdapter.ts`, `localFallbackStore.ts`)**: Local-first writes work, but offline attempt/test replays fail Firestore schema validation, `RepositorySyncService` does not handle `409` SHA conflicts on flush, and multi-tab `localStorage` caches lack `storage` event sync.
4. **PDF & Bulk Question Ingestion (`AdminPdfIngestor.tsx`, `PdfQuestionExtractor.tsx`, `aiClient.ts`)**: Extraction works, but `aiGenerateDailyPack`, `pdfIngestor`, and `pdfQuestionExtractor` omit `verificationStatus: 'ai_generated_unverified'` / `'pending_review'`, and `aiGenerateDailyPack` silently coerces invalid `correctIndex` to `0`.
5. **Group Mock Tests (`GroupMockTestPanel.tsx`, `server/groupRoomHub.ts`)**: Live WS lobby/timers/scoring work, but `lockedQuestions` exposes `correctIndex` to participants, unverified AI questions are allowed (`!== 'rejected'`), ready state isn't persisted to disk, and `github_private_repo` rooms aren't rehydrated on server restart.
6. **Global Search (`GlobalSearchModal.tsx`, `StudentDashboard.tsx:2835`)**: UI has `Notes` and `Groups` tabs, but `StudentDashboard` never passes `notes` or `groupRooms` props.
7. **Admin Dev Studio (`AdminDevStudioAssistant.tsx`, `LiveCodeEditorPanel.tsx`)**: Branch/PR approvals are `localStorage` simulations; switching tabs unmounts `LiveCodeEditorPanel` and wipes the in-memory GitHub PAT and editor buffer.
8. **Test Size Options**: Fragmented across modals (`[5,10,15,25]` in Topic modal, `[10,15,25,40]` in Adaptive Practice, `[10,25,50]` clamped at `50` in Custom Mock Builder) instead of unified `10 / 20 / 50 / 100` availability-aware options.

---

## 6. Broken Features

1. **Bulk Question Tagging Persistence (`AdminSyllabusManagerPanel.tsx:375-384`)**: Writes to `private-data/v1/questions/canonical-tags.json` which **no code anywhere reads**, never updates Firestore `questions` or `localFallbackStore`, and `AdminControlCenter.tsx` never passes `onQuestionsUpdated`.
2. **Firestore Writes for V2 Question Tags, Verification Status & `platformConfig` (`firestore.rules:116-120, 530-535`, `firestoreService.ts:2047-2085, 2369-2377`)**: `firestore.rules` omits `subjectId`, `subSectionId`, `microTopicId`, `verificationStatus`, `verifiedBy`, `verifiedAtMs`, `language`, `sourceReference`, and `settings/platformConfig`, causing remote writes to fail with `permission-denied` and diverge silently to local storage.
3. **Offline Replay of `attempts` and `tests` (`firestoreService.ts:6010-6092`)**: `syncPendingLocalOpsToCloud` includes `assessmentType` / `cameraPolicy` in Firestore `attempts` and `tests` payloads, violating `hasOnly(...)` in both `firestore.rules` and `DRAFT_firestore.rules` and quarantining queued submissions into `failedSyncOps`.
4. **Startup Cache Wipe of `RepositoryDataAdapter` (`dataReplacementPolicy.ts:289-295` vs `repositoryDataAdapter.ts:124-129`)**: `runClientStorageHardCleanup` deletes every `getcgl_repo_cache_v1_*` entry on every app boot because `writeJson` saves `updatedAtMs` while cleanup checks for `cachedAtMs`.
5. **Student Live Session Invalidation (`App.tsx:720-740` vs `useLiveDataSync.ts:129-134`)**: Intended to kick out students when Admin resets/deletes/deactivates their VIP invite, but `invitesLoaded` is only set when `isAdmin && !isAdminPreview` — always `false` for students.
6. **Admin Gateway Auth in Production / With `ADMIN_GATEWAY_SECRET` (`server.ts:115-128`, `App.tsx:266, 633`)**: Client calls `POST /api/auth/session` with `role: 'admin'` **without** `password`, triggering `403` (and `429` lockout) whenever `NODE_ENV=production` or `ADMIN_GATEWAY_SECRET` is set.
7. **`subscribeQuestions` Static GK Omission (`firestoreService.ts:2093-2161`)**: Offline/empty fallback seeds only `120` starter questions and omits the `26` questions from `gkBank.json` (unlike `fetchAllQuestionsOnce`).
8. **POSIX-only `npm` Scripts on Windows (`package.json:15, 24`)**: `build:maintenance` and `clean` fail in native Windows PowerShell/CMD.

---

## 7. Missing Features (Against Master Directive)

1. **Dynamic AI Topic Discovery & SSC Relevance Verification (Part 6)**: Users cannot enter an arbitrary manual topic (e.g., `History > Revolt of 1857 > Causes of Revolt of 1857`) to verify SSC CGL relevance, map/propose canonical taxonomy nodes dynamically, and generate the full 13-part bilingual study structure + linked practice set.
2. **10 Question Categories & Independent Answer Validation (Part 7)**: Only 4 subject keys exist (`quant`, `reasoning`, `english`, `ga`); categories like *Previous-Year Pattern, Conceptual, Statement-Based, Assertion-Reason, Multiple Correct, Multiple Incorrect, Match the Following* and independent answer/explanation verification pipelines are absent.
3. **Question Versioning & Correction Audit Trail (Part 10 & 11)**: `resolveReportedQueryWithOverride` mutates `questions/{qId}` in-place and deletes `corrected_questions_bank/{qId}` with no version history, before/after diff log, or controlled attempt-recalculation audit policy.
4. **AI Usage, Token & Cost Monitoring (Part 12)**: Server `/api/ai/chat` discards upstream `usage` tokens; no per-user/per-feature token ledger, rate-budget dashboard, or cost cap exists.
5. **Unified `10 / 20 / 50 / 100` Availability-Aware Test Sizer**: No consistent selector enforcing exact bank availability across Custom Mock, Topic Test, and Practice modes.
6. **Server-Side Auth & Server-Enforced Scoring for Firestore**: Firebase Auth is not integrated into login; scores/XP are computed client-side and written directly to Firestore.

---

## 8. Security Vulnerabilities

| ID | Severity | Vulnerability | Exact Location |
|---|---|---|---|
| **SEC-01** | **CRITICAL** | Active `firestore.rules` has **zero `request.auth`, ownership, or admin checks** — anyone with public `firebase-applet-config.json` can read `settings/adminCredentials` & `vipInvites` (`passwordHash`), tamper with questions/tests/leaderboard/XP, or read `presence` webcam snapshots. | `firestore.rules:1-963` |
| **SEC-02** | **CRITICAL** | `POST /api/auth/session` mints valid student HMAC tokens for **any arbitrary `uid`** with zero password/credential check, and in dev (no `ADMIN_GATEWAY_SECRET`) mints admin tokens with zero password check. | `server.ts:80-139` |
| **SEC-03** | **CRITICAL** | `DRAFT_firestore.rules` cannot be deployed without breaking all logins (Firebase Auth unused) and still contains a hardcoded admin email (`omkoshti8@gmail.com`), allows students to self-write up to +5000 XP/write to `leaderboard`/`xpLedger`, allows unrestricted student updates on `supportTickets`, and blocks guest group participants. | `DRAFT_firestore.rules:18, 481, 566-580, 627-656, 710-714, 842-914` |
| **SEC-04** | **HIGH** | Group room `lockedQuestions` sent to all clients contains `correctIndex` & explanations before/during the exam; `submit` trusts client `scoringConfig` & `totalTimeSec`. | `server/groupRoomHub.ts:65-73, 446-447`, `server.ts:577-578` |
| **SEC-05** | **HIGH** | Client-side password verification downloads `passwordHash` to browser/localStorage (`getcgl_local_db_v1`), accepts unsalted legacy SHA-256 hashes (`sankalp_admin_v1:` / `sankalp_vip_v1:`), and enforces only 4-char minimum password length. | `passwordHash.ts:18-21, 101-136`, `localFallbackStore.ts:99-102`, `AdminUserManagementTab.tsx:161` |
| **SEC-06** | **HIGH** | Browser-entered LLM API keys are stored in plaintext `localStorage` and used in direct browser `fetch()` calls (visible in DevTools); WebSocket `/ws/groups?token=...` leaks Bearer HMAC token in query URLs. | `aiClient.ts:84-85, 718-725`, `groupTestClient.ts:322`, `server.ts:613` |
| **SEC-07** | **MEDIUM** | Express gateway lacks `CORS` / WS `Origin` validation, lacks `CSP` & `X-Frame-Options` headers, stores login rate-limits/lockouts in memory only (keyed by IP+loginId, trivial bypass), has no rate limit on `/api/ai/chat` or `/api/repo/*`, allows client `role: 'system'` prompts in `/api/ai/chat`, and omits `Array.isArray(records)` guard on `/api/repo/migration/*` (500 crash risk). | `server.ts:33-38, 82-96, 184-197, 344-398, 606-627` |
| **SEC-08** | **MEDIUM** | `importLocalCohortSnapshot` merges imported JSON into `localStorage` without deep field validation or Firestore sync. | `localFallbackStore.ts:720-794` |

---

## 9. Data Integrity Risks

1. **Split-Brain Syllabus Progress & Question Bank**: Student syllabus progress is written to both `StudentProfile.syllabusMastery` (Firestore) and `private-data/v1/students/{uid}/syllabus-progress.json` (Gateway/`localStorage`); bulk question tags go only to unused `canonical-tags.json`.
2. **Silent Firestore Rule Rejections (`hasOnly`)**: `assessmentType`, `cameraPolicy`, `subjectId`, `subSectionId`, `microTopicId`, `verificationStatus`, `examSessionId`, `deadlineAtMs`, and `settings/platformConfig` are stripped or rejected by `firestore.rules`, causing local vs cloud state divergence and permanent offline replay failures.
3. **2.5s `raceWithWriteTimeout` Ghost Writes (`firestoreService.ts:254-284`, `firestoreQuota.ts:134-161`)**: Timed-out writes fall back locally and enqueue a replay while the underlying Firestore SDK request may still commit later, risking out-of-order overwrites or `createdAt` immutability collisions.
4. **Premature Quota Flag Reset (`firestoreService.ts:5846`)**: `syncPendingLocalOpsToCloud` clears the 30-min quota-exceeded circuit breaker before probing remote availability.
5. **Cross-Device Draft Timer Loss (`firestoreService.ts:5292`)**: `deadlineAtMs` & `sectionDeadlineAtMs` are stripped from Firestore `testDrafts`, so wall-clock timers only survive reloads in the same browser's `localStorage`.
6. **Monolithic `localStorage` Multi-Tab Race (`localFallbackStore.ts:215-255`)**: `cachedDb` in memory is not invalidated on `window.storage` events; concurrent tabs can clobber each other's writes.
7. **`GroupRoomHub` Volatility (`server/groupRoomHub.ts:41-51, 335-360`)**: Ready states aren't persisted to disk, and `github_private_repo` rooms aren't rehydrated on restart.

---

## 10. Performance Bottlenecks

1. **1-Second Global Re-Render Storm (`App.tsx:489-510`, `useStudentActivityTracker.ts:173`)**: Updating `liveActiveSec` every 1 second inside `AppWorkspace` triggers a full tree re-render of `AppWorkspace` -> `StudentDashboard` (2,887 lines) or `TcsIonTestEngine` (3,190 lines) every second, invalidating unstable hook return objects (`useStudentProctorPublisher`).
2. **Heavy Initial Bundle (~2.19 MB static assets before auth)**:
   - `hero_cgl_arena_1794665281724.jpg` (**720 KB**) imported eagerly in `AuthGateway.tsx:12`.
   - `vendor-firebase` (**567 KB**) + `index` (**424 KB**, bundling `firestoreService.ts`, starter banks, `examEngine.ts`, `syllabusTaxonomy.ts`) + `vendor-react` (**211 KB**) + `index.css` (**129 KB**) + `aiClient` (**69 KB**) + `staticGkBank` (**40 KB**).
3. **Heavy Lazy Chunks**: `StudentDashboard` (**326 KB** + `vendor-motion` **125 KB**), `AdminControlCenter` (**205 KB**), and dual PDF tools (`vendor-pdf` **443 KB** + `pdf.worker` **1.27 MB**).
4. **Broadcast `localStorage` & Listener Amplification**: `useLiveDataSync` attaches 10–15 concurrent listeners; every local write emits across all `subscribeLocalDb` listeners simultaneously; `subscribeQuestions` downloads the entire `questions` + `corrected_questions_bank` collections unbounded; `SyllabusTrackerPanel.tsx:534-540` runs O(N) question filtering inside every micro-topic render card.

---

## 11. UI/UX Problems

1. **Dark Mode Contrast Failures**: `AdminCohortProgressSection.tsx:273-370, 467-547` and `StudentDashboard.tsx:2176-2183` use light-only classes (`text-slate-900`, `bg-slate-50`, `hover:bg-slate-50`) inside dark containers.
2. **Inconsistent Design Tokens & Dead Primitives**: `src/components/ui/DesignPrimitives.tsx` is unused; components mix 6+ surface hex codes (`bg-white` vs `bg-[#faf9f6]`; `#131924` vs `#161b24` vs `#181d27` vs `#131720`).
3. **Mobile & Overlay Collisions**:
   - Quota banner (`App.tsx:1188`) and `FloatingSupportChatWidget` (`bottom-4 right-4`) overlap each other and collide with `OfflineIndicator` (`bottom-4 left-4`) on `<420px` screens.
   - `src/index.css:83-93` hides all scrollbars (`display: none`) on `<768px`, removing scroll affordance on wide tables.
   - `TcsIonTestEngine.tsx:2304` hides Calculator below `lg` (`1024px`).
   - `TcsIonTestEngine.tsx:2904-2913` exposes "Save & Pause to Pending" to one-time guests on mobile palette (hidden on desktop).
4. **Accessibility Gaps**: Exam submit/exit/section modals and mobile palette lack `role="dialog"`, `aria-modal`, `Escape` handlers, and focus trapping; `TopicActionModal` & `CustomMockBuilderModal` lack `Escape`/backdrop close; several Admin/Group inputs lack `htmlFor` or `aria-label`; brand header logos use `<a href="#top">` with `preventDefault` instead of `<button>`.
5. **Monolith Components**: `StudentDashboard.tsx` (2,887 lines), `TcsIonTestEngine.tsx` (3,190 lines), `AdminControlCenter.tsx` (2,475 lines), and `App.tsx` (1,859 lines) impede maintainability.

---

## 12. API Integration Status

| Integration | Status | Notes |
|---|---|---|
| **Express Gateway (`/api/health`, `/api/auth/*`, `/api/repo/*`, `/api/groups/*`)** | **Working locally / Misaligned in Prod** | Works when `tsx server.ts` runs locally (`http://localhost:3000`); unavailable on static GitHub Pages unless `VITE_GATEWAY_BASE_URL` points to an external Node host. Admin gateway auth fails whenever `ADMIN_GATEWAY_SECRET` or `NODE_ENV=production` is active without passing admin password. |
| **WebSocket Group Hub (`/ws/groups`)** | **Working locally** | Real-time lobby, ready sync, server countdown, and answer submission work; requires sticky single-instance Node server (in-memory hub state) and leaks token in query string. |
| **Server AI Proxy (`/api/ai/chat`, `/api/ai/status`)** | **Fixed & Working** | Now loads `.env` (`GROQ_API_KEY`), forwards `jsonMode`, and works with `tryServerAiProxy` (token key mismatch fixed). Lacks rate limiting, token telemetry, and system-prompt guard. |
| **Browser Direct LLM Fetch (`aiClient.ts`)** | **Working** | Supports Groq, OpenAI, Google Gemini, OpenRouter, Together, and Custom endpoints with `429` cooldown and `localStorage` caching. Exposes user-entered key in browser storage/network. |
| **OpenTDB / External Question Fetch (`fetchExternalQuestionsClient`)** | **Working (Legacy/Optional)** | Direct browser fetch to OpenTDB/custom URLs; depends on external CORS. |
| **GitHub Contents API (`GithubGatewayStore` & `LiveCodeEditorPanel`)** | **Untested Live** | `GithubGatewayStore` falls back to `.private-data-local/` when `GITHUB_STORAGE_*` env vars are empty; `LiveCodeEditorPanel` uses memory-only PAT (wiped on tab switch). |

---

## 13. Database Integration Status

- **Cloud Firestore (`src/lib/firebase.ts` -> `ai-studio-b4ce5a3e-d757-414c-a8c3-2f1ce12c647c`)**: **Active primary store**, directly accessed by `src/lib/firestoreService.ts` via 10–15 `onSnapshot` listeners and direct `setDoc`/`updateDoc`/`deleteDoc`. Currently unprotected (`firestore.rules` has no auth checks) and schema-mismatched against newer V2 fields (`subjectId`, `subSectionId`, `microTopicId`, `verificationStatus`, `assessmentType`, `cameraPolicy`, `settings/platformConfig`).
- **Local Fallback (`localFallbackStore.ts` + `indexedDbStore.ts`)**: Active and resilient for offline exams/drafts, though `getcgl_local_db_v1` is monolithic and lacks cross-tab sync, while `getcgl_repo_cache_v1_*` is erroneously wiped on startup by `runClientStorageHardCleanup`.
- **Private GitHub Repo / Local Gateway FS (`server/githubGatewayStore.ts`)**: Active locally (`local_gateway_fs` in `.private-data-local/`) for syllabus catalog, notes, student syllabus progress, and group rooms; GitHub API mode (`github_private_repo`) is unconfigured in `.env`.

---

## 14. Deployment Risks

1. **GitHub Pages Static Deployment vs Express Backend**: `npm run deploy` (`gh-pages -d dist`) publishes a static bundle to `https://koshti-ji.github.io/SSC-CGL/` with no `/api/*` or `/ws/groups` server unless `VITE_GATEWAY_BASE_URL` is configured and hosted separately.
2. **Unauthenticated Production Firestore Rules**: Live `firestore.rules` exposes all Firestore data until `firebaseAuthBridge` + hardened `DRAFT_firestore.rules` (with fixes for guests, XP/score integrity, and V2 schema fields) are migrated and deployed together.
3. **Production Admin Gateway Lockout**: Deploying `server.ts` with `NODE_ENV=production` immediately locks Admin out of `/api/auth/session` (403) because `App.tsx` does not supply `ADMIN_GATEWAY_SECRET`.
4. **Incomplete Baseline Backup**: `.backups/pre-renovation-baseline/` lacks `server.ts` and the workspace has no `.git` history; rollbacks must be handled carefully.
5. **Version & Workflow Desync**: `.github/workflows/app-control.yml` defaults to `2.4.0` and branch `repair/path-to-cgl`, while `package.json` is `2.5.0` and `server.ts` `/api/health` reports `2.6.0`.
6. **Leftover Root Artifacts & Unused Public Icons**: `server_out.log`, `server_err.log`, `.private-data-local/`, and unused `public/pwa-*.png` icons clutter builds/workspace.

---

## 15. Technical Debt

- **God-file monoliths**: `firestoreService.ts` (7,382 lines), `TcsIonTestEngine.tsx` (3,190 lines), `StudentDashboard.tsx` (2,887 lines), `AdminControlCenter.tsx` (2,475 lines), `aiClient.ts` (2,398 lines), `examEngine.ts` (2,274 lines), `App.tsx` (1,859 lines).
- **Dead / orphaned code**: `src/hooks/usePWAInstall.ts`, `src/components/ui/DesignPrimitives.tsx`, unused schema paths in `repositorySchemas.ts`, unused `server.ts` `/api/repo/migration/*` client path, unused `firebaseAuthBridge.ts` sign-in helpers, `public/pwa-*.png`.
- **Duplicate PDF pipelines**: `AdminPdfIngestor.tsx` and `PdfQuestionExtractor.tsx` both bundle `pdfjs-dist` (`1.71 MB` combined chunk + worker) with overlapping UI/logic.
- **Documentation sprawl**: 70+ markdown files across `docs/` with conflicting baselines (`v2.4` / `v2.5` / `v2.6`) and misleading component/API names (`LocalIndexedDbAdapter` using `localStorage`, `GitReportsSyncCard` not syncing GitHub).
- **Platform script debt**: `package.json` `clean` and `build:maintenance` fail in Windows PowerShell.

---

## 16. Baseline Verification Snapshot (Observed in Current Session)

- `npm run lint` (`tsc --noEmit`): **Passed** (exit code `0`).
- `npm test` (`scripts/run-all-tests.mjs`):
  - Outside sandbox (`BypassSandbox: true`): **242 / 242 passed** across 47 test files (`0` failed, `0` skipped).
  - Inside Windows sandbox: **240 / 242 passed**; 2 HTTP/WS integration tests in `src/storage/repositoryStorage.test.ts` failed with `connect EACCES 127.0.0.1` due to sandbox loopback restrictions.
- `npm run build` (`privacy:check public` + `vite build` + `privacy:check dist`): **Passed** (`✓ built in 6.44s`, `0` privacy/secret violations across 7 `public/` and 43 `dist/` files).

---

## 17. Recommended Implementation Roadmap (Phased Execution Plan)

> **Rule:** Execute sequentially with owner approval before schema/rules/deployment transitions. Update `PROJECT_BRAIN.md`, `CHANGELOG.md`, `BUG_REGISTER.md`, and regression tests at each phase.

| Phase | Name | Priority Objectives & Concrete Deliverables |
|---|---|---|
| **Phase 1** | **Stability & Data Integrity** | 1. Fix `runClientStorageHardCleanup` (`cachedAtMs` vs `updatedAtMs`) so `RepositoryDataAdapter` cache isn't wiped on boot.<br>2. Align Firestore write payloads (`tests`, `attempts`, `questions`) & `firestore.rules` / `DRAFT_firestore.rules` V2 fields (`assessmentType`, `cameraPolicy`, `subjectId`, `subSectionId`, `microTopicId`, `verificationStatus`, `settings/platformConfig`) so offline replays never quarantine.<br>3. Wire `AdminSyllabusManagerPanel` bulk tagging to persist to canonical question store + trigger `onQuestionsUpdated`.<br>4. Fix `App.tsx` student live-session invalidation (`invitesLoaded`), `subscribeQuestions` static GK parity, `AdminControlCenter` / `AdminUserManagementTab` initial-state sync, `GlobalSearchModal` `notes`/`groupRooms` props, and Tier-II Section-II `40m/20m` + `compact_100` label parity.<br>5. Fix `GroupRoomHub` ready persistence, `github_private_repo` room hydration, `array` guard on `/api/repo/migration/*`, and Windows `clean`/`build:maintenance` scripts. |
| **Phase 2** | **Security Hardening** | 1. **Requires Migration Plan & Owner Approval:** Implement real Firebase Auth custom/email/bridge login (or server-verified auth) so `DRAFT_firestore.rules` can replace open `firestore.rules` without breaking existing canonical UIDs (`damini_01`, `demo_123`, etc.) or guest group rooms.<br>2. Require credential verification on `POST /api/auth/session` for both students and admins; resolve `ADMIN_GATEWAY_SECRET` client flow safely.<br>3. Strip `correctIndex` and explanations from `GroupRoomHub` `sanitizeRoomForViewer` until submission/completion; compute group scores exclusively from server-side room config.<br>4. Move WS auth out of URL query string (first-frame auth message or short-lived ticket), add `CORS` / WS `Origin` allowlist, `CSP` / `X-Frame-Options`, `/api/ai/chat` rate limits + system-prompt restrictions, minimum password length `>= 8`, and upgrade legacy SHA-256 hashes on login. |
| **Phase 3** | **Architecture & Source of Truth Consolidation** | 1. Declare explicit canonical ownership per entity (e.g., unify syllabus progress in one canonical store instead of split `StudentProfile.syllabusMastery` vs `syllabus-progress.json`).<br>2. Decompose monoliths (`firestoreService.ts` -> auth/questions/attempts/proctor/sync modules; `App.tsx`, `StudentDashboard.tsx`, `AdminControlCenter.tsx`, `TcsIonTestEngine.tsx`).<br>3. Fix `raceWithWriteTimeout` ghost-write risk, `RepositorySyncService` `409` SHA conflict resolution, and multi-tab `localStorage` `storage` event sync. |
| **Phase 4** | **Study Experience & Dynamic Syllabus** | 1. Tag all 146 built-in starter/static GK questions with verified 3-ID (`subjectId`, `subSectionId`, `microTopicId`) & `verificationStatus` metadata.<br>2. Implement manual topic search/entry with SSC CGL relevance verification, dynamic sub-topic/micro-topic proposal & canonical mapping, and full 13-section bilingual study material view.<br>3. Fix `studentAnalyticsEngine.ts:411` so adaptive revision drills respect strict micro-topic isolation without silent parent-subject leakage. |
| **Phase 5** | **AI Engine & Question Generation** | 1. Build unified provider-independent AI interface supporting topic verification, 13-section study generation, 10 question categories, and independent answer/explanation validation.<br>2. Fix `aiGenerateDailyPack`, `pdfIngestor`, and `pdfQuestionExtractor` to enforce strict `correctIndex` validation and explicit `ai_generated_unverified` / `pending_review` provenance.<br>3. Add token/cost tracking in `/api/ai/chat` + `aiClient.ts`, schema validation, and AI cache versioning. |
| **Phase 6** | **Examination System** | 1. Unify `10 / 20 / 50 / 100` availability-aware test sizes across Custom Mock, Practice, and Topic tests (with honest shortfall messaging).<br>2. Support 130-Q Tier-II Paper-I mocks end-to-end and enforce `isVerifiedForScoredExam` in Group Mock rooms.<br>3. Preserve `deadlineAtMs` across devices in `testDrafts`, expose Calculator on tablet/mobile (`TcsIonTestEngine.tsx`), and hide guest Pause button on mobile. |
| **Phase 7** | **Revision & Correction Versioning** | 1. Preserve immutable question snapshots / `questionHistory` audit log on `resolveReportedQueryWithOverride` instead of in-place overwrite.<br>2. Implement explicit admin-approved attempt recalculation policy with idempotent adjustment guard. |
| **Phase 8** | **Admin Operations** | 1. Preserve `LiveCodeEditorPanel` state/PAT across Admin Dev Studio tab switches, consolidate duplicate PDF ingestion UIs, and wire Admin AI cost/health telemetry & Question Review validation. |
| **Phase 9** | **UI/UX Transformation** | 1. Standardize surfaces on `DesignPrimitives.tsx`, fix dark-mode contrast in `AdminCohortProgressSection.tsx` & `StudentDashboard.tsx`.<br>2. Fix bottom-corner fixed overlay collisions, restore mobile horizontal table scrollbars, add full `role="dialog"` + `Escape` + focus trapping across all modals, and fix `AuthGateway` mobile `<h1>` order. |
| **Phase 10** | **Performance Optimization** | 1. Isolate `useStudentActivityTracker` 1s timer into a leaf widget so `AppWorkspace` does not re-render every second.<br>2. Lazy-load hero image, starter question banks, `aiClient`, `StudentDashboard` tabs/modals, and `AdminControlCenter` tabs; decouple `subscribeLocalDb` per entity to prevent broadcast re-renders. |
| **Phase 11** | **Final QA** | 1. Execute full `tsc --noEmit`, unit/integration suites (`242+` tests), live Chromium E2E & mobile responsiveness tests, security rules emulator/verification tests, and `privacy:check`. |
| **Phase 12** | **Release Preparation** | 1. Align version strings (`2.6.0`), clean up stale workspace artifacts (`server_out.log`, `server_err.log`, unused `pwa-*.png`), verify GitHub Pages `/SSC-CGL/` + gateway deployment config, and present release package for **explicit owner approval**. |
