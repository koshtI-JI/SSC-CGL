# Path to CGL — Phase A Product & UI Audit + Redesign Proposal

**Date:** 2026-12-03  
**Scope:** Full read-only verification of [g:\ssc-cgl](file:///g:/ssc-cgl) ahead of controlled transformation Phases B–G.  
**Non-Negotiable Constraints:** Preserve all existing student accounts, canonical UIDs, XP, attempts, drafts, revision history, group rooms, `.env`, and production Firestore/GitHub Pages untouched.

---

## 1. Current Route & Shell Architecture

| Route (`appRoutes.ts`) | Workspace Host (`App.tsx`) | Purpose & Notes |
|---|---|---|
| `#/` | `AuthGateway` → `StudentDashboard` → `TcsIonTestEngine` | Student authentication, 9-tab dashboard, CBT exams, Group rooms, or `GuestGroupExamShell` when guest session is active. |
| `#/om` | `AuthGateway (admin_om)` → `AdminControlCenter` (or `adminPreviewStudent` preview) | Super Admin authentication, 15-tab management sidebar, student preview mode. |
| `#/dest-simulator` | `DestComputerSimulator` | Standalone Tier-II DEST typing simulator + 20-question Computer Knowledge MCQ test. |

**Existing Reusable Primitives (`src/components/ui/DesignPrimitives.tsx`):** `SurfaceCard`, `SectionHeader`, `MetricTile`, `StatusBadge`, and `EmptyState` already exist (141 lines) but are largely bypassed by monolithic components (`StudentDashboard.tsx` 2,934 lines, `TcsIonTestEngine.tsx` 3,241 lines, `AdminControlCenter.tsx` 2,479 lines).

---

## 2. Verified Audit Findings (Code vs. Target Vision)

### A. Navigation, Layout & Visual UX Problems
1. **9-Tab Clutter & Duplicate Controls:** `StudentDashboard` puts 9 tabs in `TopNav`, duplicates `Syllabus Tracker` / `Group Mock Tests` in Hero actions, duplicates `Back` / `Back to Admin` across `TopNav` + page headers/footers (up to 3 simultaneous Back buttons), duplicates `Formula Sheet` (`Hero` + `AspirantCoachCard`), and duplicates `Rules` in `AuthGateway` header.
2. **Fixed Overlay Collisions:** `quotaNoticeBanner` (`bottom-4 right-4 z-50` in `App.tsx`) covers `FloatingSupportChatWidget` (`bottom-4 right-4 z-40`); `OfflineIndicator` (`bottom-4 left-4`) collides on narrow mobile screens; support-ticket toasts (`top-4 right-4 z-50`) cover `TopNav` controls (`ThemeToggleButton`, `NotificationBell`, `Sign Out`).
3. **Fragmented Learning Workflow:** `'overview'` stacks 10+ vertical cards yet lacks:
   - A **Continue Learning** surface (resuming last studied topic/notes, incomplete test, and pending revision queue together),
   - A structured **Study Plan** (`dailyGoal` is a single number in `localStorage` only),
   - Longitudinal **Full Mock Score Trajectory** & time-per-question trends,
   - Specific actionable recommendations (micro-topic/mistake-tag driven rather than a single lowest-subject heuristic).

### B. Performance & Rendering Problems
1. **1-Second Global Re-Render Storm:** `useStudentActivityTracker` (`src/hooks/useStudentActivityTracker.ts`) triggers `setLiveActiveSec` every 1 second inside `AppWorkspace` (`App.tsx:476`), re-rendering `StudentDashboard`, `TopNav`, active panels, and even active `TcsIonTestEngine` every second (zero `React.memo` boundaries, non-memoized `liveSessionOverride` and `liveData` context objects).
2. **Heavy Eager Imports & Unbounded Queries:** `subscribeQuestions` loads all `questions` + `corrected_questions_bank`; `RevisionVault` fetches all missing question IDs and renders unfiltered DOM lists with no pagination.

### C. Syllabus, Question Bank & SSC Intelligence Gaps
1. **Dual Conflicting Syllabus Models:**
   - Legacy 44-chapter flat list (`MICRO_SYLLABUS_CHAPTERS` in `dreamPostCatalog.ts`) + `student.syllabusMastery` (1 attempt >80%) powers `Smart Topic Filter`, `Dream Post & Micro-Syllabus Map`, and `createSmartTopicTest`.
   - New 3-level taxonomy (`DEFAULT_SYLLABUS_CATALOG` in `syllabusTaxonomy.ts`: **12 groups, 33 subsections, 135 micro-topics**) + `studentSyllabusProgress` (2 attempts >=80%) powers `SyllabusTrackerPanel` and `TopicActionModal`.
2. **0% Canonical Tagging & Missing Year/Shift Metadata in Bundled Banks:** All **120** starter questions (`ssc*.ts`) and **26** `gkBank.json` items have `0` `subjectId`, `subSectionId`, `microTopicId`, `metadata` (`year`/`shift`), or `verificationStatus` fields—making strict 3-level filtering return 0 built-in questions until manually tagged, and making genuine year/shift PYQ trend analysis impossible on unenriched items.
3. **Optional Paper-II / Paper-III & Computer Leak into Core Pools:** Because `tier2_statistics` (`examSubjectKey: 'quant'`), `tier2_finance_economics` (`'ga'`), and `tier2_computer` (`'ga'`) reuse `'quant'`/`'ga'`, `tier1Engine.ts`, `examEngine.ts` (`buildAdaptiveQuestionSelection`, `selectCustomMockQuestions`), `firestoreService.ts` (`createSmartTopicTest`), and `tier2Engine.ts` (`tier2_computer`) do not isolate them from compulsory Tier-I / Paper-I subject pools.
4. **Hardcoded 2026 Exam Specs & Missing Tier-II Full Presets:** `tier1Engine.ts` / `tier2Engine.ts` hardcode 2026 specs rather than a versioned `ExamPatternConfig` registry by exam cycle; `createTier2FullMock` omits `official_2026_paper1_merit` (130 Qs) and `Paper-II / Paper-III` dedicated mocks; `firestoreService.ts` truncates `questionIds` at `100` (`DRAFT_firestore.rules` permits `150`).
5. **Question Quality Validation Holes:** `aiGenerateDailyPack` and `fetchExternalQuestionsClient` (`aiClient.ts`) silently coerce invalid `correctIndex` to `0`, skip option-distinctness checks, and omit `verificationStatus: 'ai_generated_unverified'`. There is no deterministic math/arithmetic solver check, explanation-answer alignment check, or near-duplicate detector.
6. **Stateless AI Mentor & Unverified Exam Dates:** `aiChatMentor` has no grounded context from student attempts, `RevisionVault`, or `SyllabusNoteDoc[]`; `aiFetchSscUpdates` asks LLMs without web grounding; `buildDeterministicTopicRevision` outputs generic meta-tips.

### D. Mock Engine, Revision Vault, DEST & Admin Gaps
1. **CBT Engine (`TcsIonTestEngine.tsx`):** `ExamCalculator` `hidden lg:flex` (unavailable on mobile/tablet) and its `1–4` keys collide with MCQ shortcuts; `ExamRoughPadModal` loses sketches on close; `QuestionTimeGraph` `onSelectQuestionNumber` is unwired; Post-Test solutions lack `All / Wrong / Skipped / Slow` filters and mistake tagging.
2. **Revision Vault (`RevisionVault.tsx`):** No real Spaced Repetition (SM-2/Leitner intervals), `mistakeTags` stored only in `localStorage`, correct answer leaks below retry options (no active-recall toggle), inline retries don't record mastery history, duplicated review code with `CompletedTestsPanel`.
3. **DEST & Computer (`DestComputerSimulator.tsx`):** Only 2 hardcoded passages; character-index diff cascades errors on a single missed character; `20` hardcoded Computer MCQs disconnected from `tier2_computer` bank & Firestore history.
4. **Admin (`AdminControlCenter.tsx` & `AdminQuestionBankPanel.tsx`):** Hard 40-question display cap with no pagination; no inline Question Edit modal (can only edit after student report); no bulk approve/reject checkboxes; `verifiedBy`/`verifiedAtMs` missing from `QuestionDoc` interface & local DB; no centralized Admin Audit Log; duplicate scoring editors (`gamification` vs `settings`); wrong-question reports lack "Dismiss (No Change)".

---

## 3. Redesign Proposal & Architecture Approach

### Recommended Visual & UX Direction: **"Sarkari Desk — Focused Editorial Workspace"**
Instead of stacking 10+ boxed cards under a crowded 9-tab header, unify the platform around a **calm, high-contrast academic workspace** inspired by precision examination & study command systems (deep slate/navy ink, crisp paper/matte-graphite surfaces, restrained sapphire primary + emerald/amber semantic cues, tabular numbers, clear 6-pillar navigation):

| Pillar (`StudentDashboard`) | Purpose & Consolidation |
|---|---|
| **1. Today (Command Desk)** | Answers the 5 aspirant questions immediately: Welcome & Target Cut-Off Progress Bar, **Continue Learning** strip (last topic/note, paused test, due revision), **Today's Adaptive Study Plan** (transparent rule-based reasons), **Performance Snapshot** (score trajectory + speed/accuracy), and **Actionable Next Steps**. |
| **2. Study & Syllabus** | **Single Unified Topic Workspace** consolidating the 135-micro-topic 3-level taxonomy (`syllabusTaxonomy.ts` as single source of truth), built-in + Admin notes, AI Quick Revision (11-section structured guide + dynamic topic relevance matching), Formula Sheet, and strict micro-topic practice launcher. |
| **3. Mock Arena** | Versioned **Tier-I, Tier-II Paper-I (60Q / 70Q / 130Q / 100Q Sim), Eligible Paper-II & Paper-III** (explicit opt-in eligibility toggle), **PYQ Explorer & Analysis** (explicitly scoped to verified years present), **Custom Mock & Group Live Rooms**, and **DEST & Computer Knowledge**. |
| **4. Revision Vault** | **Spaced-Repetition Flashcards & Active Recall Queue** (SM-2/Leitner intervals, synced mistake tags `concept | silly | calc | time | vocab`, mastery progression), combined cleanly with Attempt History & `QuestionTimeGraph` click-to-jump review. |
| **5. Analytics** | Longitudinal Full Mock score trajectory vs target post cut-off, sectional time-per-question & negative-mark leakage breakdown, cohort rank board, and honest sample-size labels. |
| **6. Profile & Readiness** | Target post & exam cycle settings, optional Paper-II (JSO/Stat) & Paper-III (AAO) eligibility toggle, daily goal/hours config (synced), offline pack cache, and printable scorecard. |

*(Top-level navigation: crisp sticky compact header on desktop + bottom 5-tab bar / drawer on mobile, eliminating duplicate Back buttons and isolating `useStudentActivityTracker` timer ticks inside a leaf telemetry context/pill so the dashboard and CBT exam engine never re-render every second!)*

---

## 4. Controlled Implementation Phases (B → G)

- **Phase B — Design System, Perf Isolation & Shell:**
  - Isolate `useStudentActivityTracker` 1s timer from `AppWorkspace` (eliminate 1s global re-renders).
  - Standardize `DesignPrimitives.tsx` + CSS tokens, fix overlay z-index/positioning (`OfflineIndicator`, `quotaNoticeBanner`, toasts, `FloatingSupportChatWidget`), deduplicate header/back controls, and upgrade Student/Admin navigation shell cleanly.
- **Phase C — Unified Study Workspace & Consolidated Taxonomy:**
  - Unify legacy 44-chapter UI callers onto canonical 135-micro-topic `syllabusTaxonomy.ts` (preserving existing `syllabusMastery` via clean read-merge migration, zero data loss).
  - Build Unified Topic Study Workspace (semantic topic lookup + SSC relevance check + 11-section study structure + contextual notes, mistakes, and instant practice).
  - Tag all 120 `STARTER_QUESTIONS` + 26 `gkBank.json` items with canonical 3-level IDs & explicit `verificationStatus` + seed curated built-in micro-topic study notes.
- **Phase D — SSC Exam Intelligence Engine & Quality Validation:**
  - Create versioned `ExamPatternConfig` registry (2022–2026 official SSC notice parameters, official source citations, Paper-II/III eligibility isolation across `tier1Engine`, `tier2Engine`, `examEngine`, `createSmartTopicTest`).
  - Build deterministic Question Quality Validator (arithmetic/algebra verification on quant calculations, 4 distinct options check, explanation-answer sanity, near-duplicate stem detection, fix `aiGenerateDailyPack` / `fetchExternalQuestionsClient` `correctIndex` coercion bug).
  - Build honest PYQ Coverage & Frequency Analyzer (explicitly displaying covered years only, never fabricating frequencies) and knowledge-base-grounded AI Study Mentor.
- **Phase E — CBT Exam Engine, Post-Test Analysis & DEST/Computer Upgrade:**
  - Fix `ExamCalculator` + `TcsIonTestEngine` shortcut collision, preserve `RoughPad` canvas across open/close, make mobile calculator accessible, add keyboard shortcut legend & in-exam question paper overview + manual Vault bookmarking.
  - Upgrade Post-Test Analysis with `All / Wrong / Skipped / Slow` filters, wired `QuestionTimeGraph` click-to-scroll, mistake tagging, and Group Result review parity.
  - Upgrade DEST (word/omission-aware diff alignment, 5+ realistic + tabular passages, Backspace tracking, Firestore-synced Computer/DEST history + `tier2_computer` bank integration).
- **Phase F — Personalized Adaptive Planner & Real Spaced-Repetition Vault:**
  - Sync `dailyGoal` & `mistakeTags` cleanly alongside existing schemas; implement SM-2/Leitner scheduling (`nextReviewAtMs`, `intervalDays`, `easeFactor`) + hidden-answer active recall mode + paginated Revision Vault.
  - Upgrade Student Dashboard Overview with **Continue Learning**, transparent **Adaptive Study Plan**, and data-driven **Recommended Actions**.
- **Phase G — Admin Verification, Audit Trail & Final Regression QA:**
  - Paginated `AdminQuestionBankPanel` with inline Question Edit modal, bulk Approve/Reject/Verify actions, `verifiedBy`/`verifiedAtMs` display, Wrong-Report "Dismiss (No Change)", unified Scoring settings, and centralized Admin Audit Log (`auditLogs`).
  - Full verification suite (`tsc --noEmit`, ESLint, `npm test`, `npm run build`, responsive/offline/rules checks) + update `PROJECT_BRAIN.md`, `FEATURE_MATRIX.md`, `BUG_REGISTER.md`, `ARCHITECTURE_DECISIONS.md`, `CHANGELOG.md`.
