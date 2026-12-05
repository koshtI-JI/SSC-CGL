# Data Migration & Zero-Loss Preservation Plan — Path to CGL

**Policy**: Zero destructive live database mutations without explicit owner approval. All existing historical student data in Firestore (`ai-studio-b4ce5a3e-d757-414c-a8c3-2f1ce12c647c`) and `private-data/` remains 100% readable and intact.

---

## 1. Preserved Canonical Identifiers & Historical Records
- **Immutable Student UIDs**: Existing student records (`damini_01`, `demo_123`, and all VIP slots 1–5) remain keyed by immutable `uid`.
- **Preserved Collections & Local Stores**:
  - `attempts`, `leaderboard`, `xpLedger`, `sessionLogs`, `revisionItems`, `testDrafts`, `progressBackups`, `students`, `vipInvites`, `mockTests`, `cohortTasks`, `reportedQueries`, `supportTickets`.
  - Browser rank progression step keys (`getcgl_rank_step_v1_<uid>`), daily goal (`getcgl_daily_goal_<uid>`), popup quiz timer (`getcgl_popup_quiz_state_v1_<uid>`), and IndexedDB offline packs.
- **Canonical Syllabus IDs**: All existing `subjectId`, `subSectionId`, `microTopicId`, and `legacySlug` values are preserved verbatim. New SSC CGL 2026 Tier-II subjects (`tier2_computer`, `tier2_statistics`, `tier2_finance_economics`) are strictly additive.

---

## 2. Backward-Compatible Schema Evolution (Additive Only)
1. **Questions (`QuestionDoc`)**:
   - Additive metadata: `verificationStatus` (`'verified_pyq' | 'admin_verified' | 'ai_generated_unverified' | 'pending_review' | 'rejected'`).
   - Legacy questions lacking `verificationStatus` remain eligible for bank display and scored mocks (treated as legacy curated bank), while AI-generated questions are strictly stamped `'ai_generated_unverified'` and excluded from official scored Tier-I/Tier-II mocks until Admin approves them (`'admin_verified'`).
   - Invalid questions (missing/out-of-range `correctIndex` or duplicate/empty options) are rejected at normalization time rather than silently corrupted to `correctIndex = 0`.
2. **Tier-II Paper Scheme**:
   - Existing Tier-II attempts remain viewable in `CompletedTestsPanel` and `ProgressChartPanel` with their stored `maxScore` and `sectionStats`.
   - New Tier-II Paper-I full mocks use the official SSC CGL 2026 specification (Section-I 60 Qs/180m, Section-II 70 Qs/210m, Section-III Computer 20 Qs/60m qualifying, +3/-1; plus DEST Section-IV 15m qualifying and optional Paper-II/Paper-III metadata).
3. **Micro-Topic Mastery**:
   - Existing `MicroTopicProgressRecord` documents require zero migration.
   - `computeMicroTopicBadge` now distinguishes `practiced` / `proficient` (1 attempt >80%) from sustained `mastered` (≥2 attempts with >80% accuracy), preventing single-attempt overclaiming without discarding any student's existing `testsAttempted` or `bestAccuracy`.
4. **Group Rooms (`GroupRoomDoc`)**:
   - Additive status values (`'created'` on room, `'ready'` / `'disconnected'` on participant).
   - Persisted `private-data/v1/groups/*.json` files are hydrated automatically on server boot for Admin Group Exam History.
   - Temporary expired/cancelled rooms with zero finalized results remain subject to Hard Deletion Policy (`shouldHardDeleteGroupRoom`), while completed rooms with scores are preserved.

---

## 3. Hard Replacement & Cleanup Guarantees
- Password resets & Login ID changes immediately revoke active gateway sessions & WebSockets (`/api/auth/revoke-user`) and overwrite canonical credentials with zero password history copies.
- Wrong-question report resolution updates the canonical Question Bank document directly and deletes obsolete override copies (`resolveReportedQueryWithOverride`).
