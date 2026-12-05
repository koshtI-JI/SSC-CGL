# Master Feature Inventory — Path to CGL

**Platform**: Path to CGL (`v2.5.0` → Renovated `v2.6.0` baseline)
**Stack**: React 19 + TypeScript + Tailwind CSS v4 + Vite 8 + Express 5 + WebSocket (`ws`) + Firebase Firestore (`ai-studio-b4ce5a3e-d757-414c-a8c3-2f1ce12c647c`) + IndexedDB
**Audit Date**: 2026-11-21
**Non-Destructive Backup Snapshot**: `.backups/pre-renovation-baseline/` (183 source files preserved prior to renovation)

---

## 1. Identity, Motivation & Brand Core
- **Brand**: Path to CGL — Private VIP SSC CGL Preparation Suite (max 5 VIP student seats + Super Admin Control Center on `/om`).
- **Rank & Progression System** (`src/utils/examEngine.ts`, `src/components/RankBadge.tsx`):
  - Multi-tier Aspirant Ranks including Silver & Gold tiers (`computeStudentRankTier`, `computeRankTierFromStep`).
  - Automatic **Rank Promotion Celebration Overlay** (`RankLevelUpOverlay`) persisted per student UID (`getcgl_rank_step_v1_<uid>`).
- **Gamification & Motivation**:
  - Total XP, Activity-Weighted Reward Multiplier (`1.0x` → tier scaling), Active Study Streak (7-day & lifetime), Daily Goal Selector (`25 / 50 / 100 Qs`), Scratch-Card Bonus XP Rewards (`ScratchRewardModal.tsx`), Pop-up 2-Hour Active Study Flash Quiz (`PopupRewardQuizModal.tsx`).
  - **Dream Post & Physical Standards Checklist** (`src/utils/dreamPostCatalog.ts`, `StudentDashboard.tsx`): Target post selector (ASO CSS, Income Tax Inspector, GST/Excise Inspector, AAO, etc.), UR benchmark Tier-I/Tier-II cutoffs, Inspector height/walking/cycling self-checklists.
  - **Daily Study Coach** (`src/utils/studyCoach.ts`, `src/components/AspirantCoachCard.tsx`): Weakest-subject detection, one-click Focus Booster drill, daily quota pacing, formula quick-open.

---

## 2. Authentication, Access & Route Boundaries
- **Routes** (`src/utils/appRoutes.ts`, `src/App.tsx`):
  - `/` — Student Portal (VIP Login ID + Password, plus One-Time Guest Group Exam Join via Room Code + Display Name).
  - `/om` — Super Admin Control Center (Admin Login ID + Password; hidden from public Student login).
  - `/dest` — SSC CGL DEST Typing & Computer Knowledge Simulator.
  - `?join=<ROOM_CODE>` — Direct Group Exam invite deep link (supports both logged-in VIP students and sandboxed one-time Guests).
- **Session & Security** (`src/utils/passwordHash.ts`, `src/utils/guestSession.ts`, `server.ts`, `server/githubGatewayStore.ts`):
  - Salted PBKDF2-SHA256 client/server password hashing (`pbkdf2_v1`) with backward-compatible legacy SHA-256 verification and transparent upgrade.
  - Signed HTTP session tokens (`HMAC-SHA256`) from Express `/api/auth/session` with per-account lockout and server-side credential enforcement.
  - Strict One-Time Sandboxed Guest Session (`sessionStorage`-scoped, single-room-only, auto-expires on submission/close, zero persistent VIP access).
  - Zero public signup; zero visible Google/Firebase email auth UI.

---

## 3. Student Portal Capabilities (`src/components/StudentDashboard.tsx` & Child Panels)
1. **Mocks & Tasks (`overview`)**:
   - Hero Welcome Card with avatar, RankBadge, VIP slot, Target Post cut-off, Cohort Rank, Total XP, Average Accuracy, Study Time, Reward Rate, and Lifetime Stats strip.
   - Quick Actions: Syllabus Tracker, Group Mock Tests, DEST & Computer Simulator, Custom Mock Builder, Formula Sheet, Edit Profile, Rules Guide, Global Search (`⌘K` / `/`).
   - Aspirant Coach Card (`AspirantCoachCard.tsx`).
   - **SSC CGL 2026 Exam Engine** (`tier1Engine.ts`, `tier2Engine.ts`): Tier-I (100 Qs, 200 marks, 60 min, 4×15m, +2/-0.50) and Tier-II Paper-I (Session-I 2h15m: Sec-I Math 30 [30m] + Reasoning 30 [30m] = 60 Qs/180m; Sec-II English 45 [40m] + GA 25 [20m] = 70 Qs/210m; Sec-III Computer Knowledge 20 Qs/60m/15m qualifying; Session-II DEST 15m ~2000 key depressions qualifying; +3/-1) plus Paper-II Statistics (Optional) & Paper-III Finance & Economics (Optional) specs.
   - **Smart Topic Filter** (`SyllabusTopicDropdown.tsx`, `createSmartTopicTest`) with strict shortfall transparency (never silently pads unrelated topics).
   - **Dream Post & Micro-Syllabus Map** (`dreamPostCatalog.ts`).
   - **Daily Missions / Cohort Tasks** with Scratch-Card XP claim and Expired/Past Missions drawer.
   - **Daily Automated Mock Suite & Published Tests** with scope filter (`All`, `Full`, `Quant`, `Reasoning`, `English`, `GA`), draft resume badges, and Offline IndexedDB Cache (`indexedDbStore.ts`, `OfflineIndicator.tsx`).
   - **Smart Adaptive Practice & Revision Re-Test Launcher** (scope, question count, Revision Vault mix, optional AI fresh generation).
2. **Syllabus Tracker (`syllabus`)** (`SyllabusTrackerPanel.tsx`, `TopicActionModal.tsx`, `syllabusTaxonomy.ts`, `syllabusCatalog.ts`, `microTopicFilter.ts`):
   - Canonical Subject → Sub-Section → Micro-Topic tree across General Awareness (History, Polity, Geography, Economy, Science, Static GK), Quant, Reasoning, English, plus Tier-II Computer Knowledge, Statistics (Paper-II Optional), and Finance & Economics (Paper-III Optional).
   - Reading vs Practicing vs Mastering vs Revision stages; parent progress strictly rolled up from child micro-topics.
   - Bilingual Notes & PDF reader, strict 3-ID isolated micro-topic practice launcher.
3. **Group Mock Tests (`groups`)** (`GroupMockTestPanel.tsx`, `GuestGroupExamShell.tsx`, `GroupResultReviewView.tsx`, `groupTestEngine.ts`, `groupRoomHub.ts`, `groupRoomFirestore.ts`):
   - Create/Join private exam rooms (Live Synchronized & Challenge modes), Invite link copy, Lobby with live Ready/Not Ready states, strict 100%-Ready Host Start Gate, simultaneous start via WebSocket + Firestore `onSnapshot`, real-time timer sync, individual submission without premature room completion, combined Leaderboard & Question-by-Question Review.
4. **Pending Tests & Drafts (`pending`)** (`PendingTestsPanel.tsx`): Auto-saved drafts & incomplete attempts with resume support.
5. **Completed Tests (`completed`)** (`CompletedTestsPanel.tsx`, `QuestionTimeGraph.tsx`): Attempt history, cutoff evaluation (`cutoffEvaluator.ts`), bilingual solutions, time-per-question analysis, and one-click revision re-test.
6. **Progress & Activity (`progress`)** (`ProgressChartPanel.tsx`, `studentAnalyticsEngine.ts`, `PrintableReportModal.tsx`): Subject accuracy trends, 7-day/30-day attendance log, activity multiplier breakdown, printable progress report.
7. **Live Leaderboard (`leaderboard`)** (`LeaderboardPanel.tsx`): Real-time VIP cohort rankings, XP ledger transparency, UID-matched avatars, accuracy & streak comparison.
8. **Revision Vault (`vault`)** (`RevisionVault.tsx`, `revisionHistory.ts`): Auto-captured wrong/bookmarked questions, mastery toggle, subject-filtered Vault Re-Test launcher, wrong-question reporting (`ReportQuestionModal.tsx`).
9. **Profile & Backups (`profile`)** (`StudentProfilePanel.tsx`, `EditProfileModal.tsx`, `avatarUpload.ts`): Avatar upload, personal targets, JSON progress backup & restore.
10. **Exam Engine & Exam Utilities**:
    - `TcsIonTestEngine.tsx`: Full TCS iON CBT simulator with bilingual EN/HI toggle, section lock timers (`examTimer.ts`), palette statuses, `ExamCalculator.tsx` (`calculatorEngine.ts`), `ExamRoughPadModal.tsx`, `ReportQuestionModal.tsx`, `CameraRulesModal.tsx`, camera proctoring enforcement (`cameraPolicy.ts`, `useStudentProctorPublisher.ts`).
    - `DestComputerSimulator.tsx` (`destSimulator.ts`, `destHistoryStore.ts`): 15-min ~2000 key depressions typing simulator with WPM, error %, keystroke breakdown, and persistent history.
    - `GlobalSearchModal.tsx`: Unified bilingual search across syllabus, questions, explanations, notes/PDFs, formulas, tests, vault, and group history.
    - `StudyFormulaBoosterModal.tsx`, `RulesGuideModal.tsx`, `FloatingSupportChatWidget.tsx`, `NotificationBell.tsx`, `ThemeToggleButton.tsx`, `RemoteControlScreen.tsx`.

---

## 4. Super Admin Control Center (`/om` — `AdminControlCenter.tsx`)
All existing Admin modules inventoried and preserved under clean grouped navigation:
1. **Overview**: Operations & Engineering Health (`AdminControlCenter.tsx`), Cohort Leaderboard (`LeaderboardPanel.tsx`), Deep Student Progress & Git Reports (`AdminCohortProgressSection.tsx`, `GitReportsSyncCard.tsx`).
2. **Students**: VIP 5-Slot Account Manager (`AdminUserManagementTab.tsx`), Login ID / Password Reset with Hard Replacement Policy (`dataReplacementPolicy.ts`), Admin Credential Manager.
3. **Academic Management**:
   - **Question Bank & Review Queue**: Full filterable bank viewer, approval/rejection workflow (`ai_generated_unverified` / `pending_review` → `admin_verified` / `rejected`), duplicate detection, bulk JSON/CSV import (`bulkParser.ts`), and guarded Wipe Questions modal (`WipeQuestionsModal.tsx`).
   - **Syllabus & Notes Manager** (`AdminSyllabusManagerPanel.tsx`): Canonical taxonomy CRUD, bilingual notes/PDFs, legacy question mapping analyzer.
   - **PDF Ingestion** (`AdminPdfIngestor.tsx`, `pdfIngestor.ts`): PDF syllabus/note ingestion pipeline.
   - **PDF Question Extractor** (`PdfQuestionExtractor.tsx`, `pdfQuestionExtractor.ts`): Structured MCQ extraction from exam PDFs into review queue.
4. **Examinations**:
   - **Mock Tests & Daily Suite**: Manual composer, Daily Automation Suite generator, Blueprint Custom Mock JSON Builder & Portable Importer/Exporter (`adminCommandCenter.ts`).
   - **Group Exam History**: Admin audit view of all live & persisted group exam rooms (`GET /api/admin/groups`), participants, scores, timestamps, and statuses.
5. **Quality & Support**:
   - **Wrong-Question Reports**: Pending vs Completed partition, live canonical Question Bank override editor (hard-deletes obsolete override copies).
   - **Support Tickets**: Open/Resolved queue with instant student push notification reply.
6. **Monitoring**:
   - **Live Proctoring & Camera Events** (`AdminLiveProctorPanel.tsx`): Live presence telemetry, camera state & policy compliance monitoring.
7. **Platform Management**:
   - **XP & Gamification Policy**: Dynamic marking/XP formula, activity multiplier preview, manual XP adjustment with ledger audit, Cohort Task creator.
   - **Dynamic Settings & Cutoff Benchmarks** (`DynamicSettingsManagerPanel.tsx`, `platformConfig.ts`).
   - **App Control & Hard Cleanup** (`AdminAppControlPanel.tsx`, `remoteControl.ts`, `cacheCleanup.ts`): Maintenance banner, version/app-control JSON, stale cache & expired temporary record hard cleanup.
   - **Secure Developer Tools** (`AdminDevStudioAssistant.tsx`, `LiveCodeEditorPanel.tsx`, `aiDevOrchestrator.ts`, `githubCodeEditor.ts`, `projectBrain.ts`).

---

## 5. Backend Server, Storage & Question Banks
- **Express 5 + WebSocket Server** (`server.ts`, `server/githubGatewayStore.ts`, `server/groupRoomHub.ts`):
  - `/api/health`, `/api/auth/session`, `/api/ai/chat` (new server-side AI proxy), `/api/storage/*` (repository-backed private data gateway), `/api/group/*` (live room create/join/ready/start/submit/cancel), `/api/admin/groups` (Admin group room history), WebSocket `/ws/group-room`.
- **Storage & Sync Layers**:
  - `src/lib/firebase.ts`, `src/lib/firestoreService.ts`, `src/lib/groupRoomFirestore.ts`, `src/storage/repositoryDataAdapter.ts`, `src/utils/cloudFirstSync.ts`, `src/utils/syncReplayPlanner.ts`, `src/utils/indexedDbStore.ts`, `src/utils/localFallbackStore.ts`.
- **Built-In Verified Banks**:
  - `src/data/starterQuestions.ts`, `src/data/syllabusNotesSeed.ts`, `src/utils/staticGkBank.ts`, `src/utils/dreamPostCatalog.ts`.
