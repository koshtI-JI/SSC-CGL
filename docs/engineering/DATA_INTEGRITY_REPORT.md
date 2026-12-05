# PATH TO CGL — Data Integrity & Persistence Report

- **Audit Date**: 2026-11-19
- **Production Database Status**: Live Firestore (`ai-studio-b4ce5a3e-d757-414c-a8c3-2f1ce12c647c`) was **NOT** mutated during any test or repair step. All browser E2E checks intercepted `firestore.googleapis.com` and operated exclusively on isolated browser storage.

---

## 1. Existing Student Account & History Preservation
- **Immutable UIDs Preserved**:
  - `damini_01` (`damini_888`) — UID, attempts, XP ledger, and profile untouched.
  - `demo_123` (`demo@123`) — UID, attempts, XP ledger, and avatar untouched.
  - 5-student VIP cohort slot capacity enforced cleanly without altering slot mapping.
- **Backward-Compatible Authentication**:
  - `verifyPasswordHash()` transparently verifies both existing 64-hex SHA-256 hashes and new `pbkdf2_v1$...` hashes (`98` chars `<= 128` Firestore schema cap). Zero students or Admin accounts are locked out.
- **Portable Cohort Backups**:
  - `exportLocalCohortSnapshot()` strips `adminCredentials` and `vipInvites[*].passwordHash` before export.
  - `importLocalCohortSnapshot()` never overwrites existing `adminCredentials` or non-empty VIP password hashes.

## 2. Offline-First & Sync Queue Integrity
- **Zero-Drop Durable Queue**: Verified `queuePendingSyncOp()` in `src/utils/localFallbackStore.ts` maintains the full queue without truncation and mirrors both `localDb` and sync queues (`pendingSyncOps`, `failedSyncOps`) to IndexedDB (`src/utils/indexedDbStore.ts`).
- **Fixed Sync Replay `createdAt` Corruption / `PERMISSION_DENIED` (P1-01)**:
  - Previously, replaying queued updates for `vipInvite`, `student`, `question`, `test`, `revisionItem`, `task`, `supportTicket`, and `reportedQuery` sent `createdAt: serverTimestamp()`, triggering Firestore rule rejections (`incoming().createdAt == existing().createdAt`).
  - Now `syncPendingLocalOpsToCloud()` checks `getDoc(ref)` and uses `planSyncDocMutation()` to call `updateDoc` for existing documents (preserving original `createdAt`), and two-step `setDoc(status: 'open')` -> `updateDoc(status: 'resolved')` for offline-created resolved tickets/reports.
  - Added preservation of `assessmentType`, `cameraPolicy`, and `examMode` fields during `test` and `attempt` offline sync replay so metadata is never lost when created offline.
- **Fixed Exam-Time Offline Protection (P1-02)**:
  - Active mock exams and DEST simulator sessions now defer offline auto-logout so a temporary 60-second network drop during a test never wipes session state or interrupts an attempt.

## 3. DEST & Computer Knowledge Persistence (P2-02)
- Added per-student localStorage persistence (`getcgl_dest_history_v1_${uid}`) via `src/utils/destHistoryStore.ts`.
- Stores up to 100 newest-first DEST Typing and Computer Knowledge results per student, isolated by `uid`, resilient against corrupted JSON, and without writing invalid `testId` documents to Firestore `/attempts` (whose rules require `exists(/tests/{testId})`).
- Verified live in Chromium (`master-r3-dest-persisted.png`): both DEST Typing and Computer Knowledge attempts persist cleanly across full page reload.

## 4. XP Ledger Completeness (P2-01)
- Updated Admin `subscribeXpLedger` query to include `'quiz_reward'` alongside `['test', 'task', 'admin']`, ensuring Admin cohort analytics and student XP totals reconcile accurately.
- Deterministic XP ledger IDs (`resolveDeterministicXpLedgerId`) and attempt IDs (`resolveDeterministicAttemptId`) continue to prevent duplicate XP awards on retry/reconnect.
