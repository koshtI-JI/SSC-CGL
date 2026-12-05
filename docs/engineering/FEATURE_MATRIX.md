# Feature Matrix — Path to CGL v2.7.0 (9-Point Specification)

## 1. Unified Study & Syllabus Workspace
- **Purpose:** Single consolidated hub to browse SSC CGL's 135 micro-topics across 12 subject groups, search semantically, read Admin or structured study sheets, review past mistakes on that topic, and launch strict micro-topic practice tests.
- **User Workflow:** Open `Study & Syllabus` (or click the book shortcut on any Overview chapter tile) → search English/Hindi/fuzzy alias → open `TopicActionModal` → study Markdown/PDF notes or 11-section Quick Revision Summary → inspect topic Vault mistakes → toggle `Mark as Read` or launch `Exact Topic Test`.
- **UI Architecture:** `SyllabusTrackerPanel.tsx` (KPI summary, semantic suggestion strip, 3-level accordion) › `TopicActionModal.tsx` (`Topic Overview`, `Study Topic`, `Take Topic Test`).
- **Data Flow & Schema:** `DEFAULT_SYLLABUS_CATALOG` + Firestore/Repo `syllabus-catalog.json`, `syllabus-notes.json`, and `MicroTopicProgressRecord` merged non-destructively with legacy `student.syllabusMastery`. All 146 built-in questions canonically tagged via `canonicalStarterTags.ts`.
- **Edge Cases Handled:** Missing admin notes trigger deterministic/AI 11-section guide; unmatched custom queries generate `buildCustomStudyMicroTopic` instead of `"Topic not found"`; shortfall exact pools offer shorter exact test or tagged AI generation without silent cross-topic leakage.
- **Security & Validation:** `safeMarkdown.ts` strips unsafe HTML/scripts and blocks non-HTTPS PDFs; `matchesExactMicroTopic` enforces strict 3-ID match.
- **Performance Impact:** Memoized catalog search and topic counters; no per-second timer re-renders.
- **Failure Behavior:** Offline AI falls back cleanly to `buildDeterministicTopicRevision`; repository sync queues locally if gateway is unreachable.
- **Dependencies & Verification:** `src/utils/syllabusTaxonomy.test.ts`, `src/data/sscStarterBank.test.ts`, `src/utils/staticGkBank.test.ts`.

## 2. SSC Exam Intelligence Engine & Deterministic Validator
- **Purpose:** Model official versioned SSC CGL patterns (`2022`–`2026`), isolate optional/qualifying Tier-II pools from core exams, report empirical PYQ coverage honestly, and reject malformed/duplicate/mathematically flawed generated MCQs.
- **User Workflow:** Launches automatically across Tier-I, Tier-II Paper-I/II/III, Smart Topic, Adaptive, and AI generation flows, plus interactive inspection via `Exam Pattern & PYQ Coverage` in `Study & Syllabus` (`SyllabusTrackerPanel.tsx`) and PYQ/category insights in Admin `Question Bank & Review` (`AdminQuestionBankPanel.tsx`).
- **UI Architecture:** `StudentDashboard.tsx`, `SyllabusTrackerPanel.tsx` (`Exam Pattern & PYQ Coverage` panel), `AdminQuestionBankPanel.tsx` (collapsible PYQ coverage summary + category badges), `AdminControlCenter.tsx`, and `TopicActionModal.tsx`.
- **Data Flow & Schema:** `sscExamIntelligence.ts` provides `SSC_CGL_PATTERN_REGISTRY`, `isCoreExamPoolQuestion`, `analyzePyqDataset`, `classifyQuestionCategory`, and `validateQuestionBatch`.
- **Edge Cases Handled:** Excludes `tier2_statistics`, `tier2_finance_economics`, `tier2_computer` from Tier-I & Paper-I Merit; validates 4 distinct options, integer `0..3` `correctIndex`, stem similarity, and algebraic checks (`x ± 1/x`, `P% of N`).
- **Security & Validation:** Rejects AI items with out-of-range `correctIndex` instead of clamping to `0`; stamps `ai_generated_unverified` and `schemaVersion: 2`.
- **Performance Impact:** Sub-millisecond synchronous array checks on batch sizes ≤ 50.
- **Failure Behavior:** Bad AI rows are dropped safely rather than stored in the Question Bank.
- **Dependencies & Verification:** `src/utils/sscExamIntelligence.test.ts`, `tier1Engine.test.ts`, `tier2Engine.test.ts`, `examEngine.test.ts`.

## 3. Grounded AI Cohort Mentor & Telemetry
- **Purpose:** Ground mentor guidance inside the student's actual weak subjects, accuracy, Revision Vault backlog, and official SSC CGL rules while tracking browser session token usage.
- **User Workflow:** Open floating `Support / AI Mentor` widget → ask conceptual or strategy doubts → mentor responds with personalized focus hints; Admin views session telemetry under `Audit & AI Usage`.
- **UI Architecture:** `FloatingSupportChatWidget.tsx` + `AdminControlCenter.tsx` (`audit` tab).
- **Data Flow & Schema:** `App.tsx` passes `attempts` and `revisionItems` into `FloatingSupportChatWidget.tsx`, which computes `MentorGroundingContext` for `aiChatMentor` (`aiClient.ts`).
- **Edge Cases Handled:** Missing API keys trigger grounded offline mentor fallback referencing weak subjects & due Vault items; explicit instruction prohibits fabricating unverified facts or promising selection.
- **Security & Validation:** Gateway `/api/ai/chat` rejects injected mid-conversation `system` roles (`HTTP 400`).
- **Performance Impact:** Bounded `attempts.slice(0, 8)` & `history.slice(-12)` computation.
- **Failure Behavior:** Displays helpful offline strategic fallback if API rate-limited or disconnected.
- **Dependencies & Verification:** `src/lib/aiClient.test.ts`.

## 4. Upgraded TCS iON CBT Engine, Rough Pad & Group Review Parity
- **Purpose:** Realistic SSC exam hall experience without shortcut bugs, lost sketches, or mobile calculator limitations, plus richer post-test and group post-exam diagnostics.
- **User Workflow:** Launch any mock → toggle `Paper` overview drawer, `Calculator` (all viewports), `Rough Pad` (sketch persists), `Bookmark` question, or `?` shortcut hints → submit → filter solutions (`All/Wrong/Skipped/Correct/Slow`), tag causes, or click bars on `QuestionTimeGraph`.
- **UI Architecture:** `TcsIonTestEngine.tsx`, `ExamRoughPadModal.tsx`, `GroupResultReviewView.tsx`.
- **Data Flow & Schema:** `submitTestAttempt` accepts `flaggedQuestionIds?: string[]` to file manually bookmarked items (even correct ones) into `students/{uid}/revisionVault`.
- **Edge Cases Handled:** Shortcuts disabled whenever Calculator, Rough Pad, Question Paper, Next Section, Submit, or Exit dialogs are active; Group Review shares `QuestionTimeGraph` jump navigation.
- **Security & Validation:** Strict Group room redaction (`correctIndex: -1` until reveal) preserved untouched.
- **Performance Impact:** Canvas bitmap exported only on pointer-up/clear rather than every mouse move.
- **Failure Behavior:** Vault bookmarking queues offline if Firestore is unavailable.
- **Dependencies & Verification:** `npm run lint` (`tsc --noEmit`), `groupTestEngine.test.ts`.

## 5. Upgraded DEST Typing & Computer Knowledge Simulator
- **Purpose:** Authentic SSC CGL Tier-II Session-II DEST practice across diverse narrative and numeric-tabular passages with fair omission-tolerant accuracy calculation, plus topic-wise Computer Knowledge learning modules and MCQs.
- **User Workflow:** Open `/dest-simulator` → pick from 5 passages (`>=2000` chars) → type with Backspace telemetry & copy/paste block → view net/gross WPM, omission/extra/substitution counts, and 5% error qualifying threshold; switch to the **Computer Knowledge** tab to study 5 structured lessons (`COMPUTER_TOPIC_LESSONS`: Architecture & CPU, OS & Memory, MS Office Shortcuts, Networking & OSI/Ports, Cyber Security) before launching the 20-question Computer MCQ drill.
- **UI Architecture:** `DestComputerSimulator.tsx` + `src/utils/destSimulator.ts`.
- **Data Flow & Schema:** Bounded word-level LCS (`alignTypedWordsToTarget`) handles single-word omissions and mid-word partial prefixes cleanly without cascade character penalties.
- **Edge Cases Handled:** Mid-word cutoff (`slice(0, 2000)`) and trailing spaces handled cleanly without false end-of-input penalties.
- **Security & Validation:** Paste disabled in typing input (`onPaste` blocked).
- **Performance Impact:** DP runs smoothly over O(W²) bounded window (~400 words) with negligible frame cost.
- **Failure Behavior:** Results persist locally via `destHistoryStore.ts` even offline.
- **Dependencies & Verification:** `src/utils/destSimulator.test.ts`, `src/utils/destHistoryStore.test.ts`.

## 6. Adaptive Daily Study Planner, Score Trajectory & SM-2 Revision Vault
- **Purpose:** Replace passive revision lists with spaced-repetition active recall (`Again / Hard / Good / Easy`), transparent rule-based daily plans, and post-specific score trajectory tracking.
- **User Workflow:** Review `Continue Learning & Adaptive Today Plan` on `Today` tab → resume paused mock draft or open `Revision Vault` → use `Due Today (SRS)` + `Active Recall: ON` → rate cards or click `Re-Test Wrong` inside History Review Mode → inspect 200-scale Trajectory vs Dream Post cut-off on `Analytics`.
- **UI Architecture:** `StudentDashboard.tsx`, `RevisionVault.tsx`, `ProgressChartPanel.tsx`, `StudentProfilePanel.tsx`.
- **Data Flow & Schema:** Optional SM-2 fields (`nextReviewAtMs`, `intervalDays`, `easeFactor`, `repetitionCount`, `mistakeTag`) on `RevisionItemDoc` and `optInPaper2Jso` / `optInPaper3Aao` on `StudentProfile`.
- **Edge Cases Handled:** Legacy Revision Vault items without SM-2 fields default cleanly to `isRevisionDueNow = true` until rated; Vault lists paginate 20 cards/page.
- **Security & Validation:** Additive optional schema fields maintain backward compatibility with `firestore.rules` & offline sync.
- **Performance Impact:** Pagination caps rendered Vault DOM nodes at 20 per page.
- **Failure Behavior:** Offline SRS interval updates & mistake tags save via local fallback DB cleanly.
- **Dependencies & Verification:** `src/utils/studyCoach.test.ts`, `src/utils/revisionHistory.test.ts`.

## 7. Admin Question Review, Inline Editor & Audit Trail
- **Purpose:** Allow admins to verify, bulk-triage, inline-edit, or dismiss reported questions cleanly with traceability while preserving historical attempt integrity.
- **User Workflow:** Open `/om` Admin → `Question Bank & Review` (paginated 25/page, quality filters, bulk Approve/Reject, Edit Question modal) or `Wrong-Q Reports` (`Dismiss (No Change)` or `Save Override`) → inspect `Audit & AI Usage`.
- **UI Architecture:** `AdminQuestionBankPanel.tsx`, `AdminControlCenter.tsx`, `src/utils/adminAuditTrail.ts`.
- **Data Flow & Schema:** `updateQuestionVerificationStatus`, `resolveReportedQueryWithOverride`, `dismissReportedQueryNoChange`, and `recordAdminAuditEntry`. Historical `attempts` snapshots are never altered when canonical questions change.
- **Edge Cases Handled:** False-alarm student error reports transition to `resolved` without touching question content.
- **Security & Validation:** Inline edits update canonical `questions/{id}` + delete obsolete overrides + refresh IndexedDB offline packs.
- **Performance Impact:** Pagination (`25/page`) eliminates slow renders when the bank grows beyond 40+ questions.
- **Failure Behavior:** Audit trail fails gracefully if `localStorage` is unavailable; local fallback stores edits offline cleanly.
- **Dependencies & Verification:** `npm run lint`, `adminCommandCenter.test.ts`.

## 8. Calm Focus Today Hub, 5-Min Speed Booster, Vocab SM-2 & Gift Milestones
- **Purpose:** Eliminate visual/gamified noise on `Today` while adding high-ROI SSC CGL speed & vocabulary tools plus personalized exam countdown & milestone rewards.
- **User Workflow:** Open `Today` (Calm Focus default) → review Exam Countdown & 3 core signals → launch `5-Min Speed Drill`, `Vocab Cards` (SM-2 flip cards), or `Last-Minute ★` → customize Target Date, encouragement note & milestone treats via `Countdown & Gift Rewards` (`GiftSettingsModal.tsx`); review `>60s Time Traps` & `<20s Rush Wrong` after mocks.
- **UI Architecture:** `StudentDashboard.tsx`, `CalculationSpeedModal.tsx`, `VocabFlashcardsModal.tsx`, `LastMinuteRevisionModal.tsx`, `GiftSettingsModal.tsx`, `AiKeySettingsModal.tsx` (Groq/Gemini focus), `StudentProfilePanel.tsx`.
- **Data Flow & Schema:** Per-UID `localStorage` keys (`getcgl_calc_drill_stats_v1_{uid}`, `getcgl_vocab_srs_v1_{uid}`, `getcgl_study_gift_v1_{uid}`, `getcgl_starred_revision_v1_{uid}`) with safe in-memory fallback.
- **Edge Cases Handled:** Pop-up quizzes stay disabled unless explicitly opted in; `Dobara Puchna` (`again`) keeps vocab cards in the immediate Due queue; zero private user data stored in code or `public/`.
- **Dependencies & Verification:** `src/utils/calculationDrill.test.ts`, `src/utils/vocabDeck.test.ts`, `src/utils/giftAndFocusConfig.test.ts`.
