# PATH TO CGL — Root Cause Analysis (RCA)

This document details the engineering root causes of the critical and high-impact defects uncovered during the master diagnosis.

---

## RCA-01: Admin First-Time Setup Bypass (P0-01)
- **Files**: `src/lib/firestoreService.ts` (`getAdminCredentialsStatus`, `saveAdminCredentials`), `src/components/AuthGateway.tsx`
- **Root Cause**: `getAdminCredentialsStatus()` collapsed three distinct states — (a) Firestore reached and doc absent, (b) Firestore reached and doc present, and (c) Firestore unreachable due to offline/timeout/quota — into a single boolean `{ initialized: boolean }`. Whenever `getDoc` threw, timed out at 1500ms, or was skipped offline on a fresh browser without cached `localCreds`, it returned `{ initialized: false }`. `AuthGateway.tsx` then rendered the first-time password creation form and `saveAdminCredentials()` overwrote `settings/adminCredentials` without checking remote existence.
- **Systemic Fix**: Introduced an explicit `reachable: boolean` contract and fail-closed default (`initialized: true, reachable: false`) on any network/quota/timeout failure. `saveAdminCredentials` now accepts `{ requireUninitialized: true }` and performs a mandatory remote `!existingSnap.exists()` check prior to writing.

## RCA-02: Offline Sync Replay `PERMISSION_DENIED` Failures (P1-01)
- **Files**: `src/lib/firestoreService.ts` (`syncPendingLocalOpsToCloud`), `src/utils/syncReplayPlanner.ts`, `firestore.rules`
- **Root Cause**: Firestore security rules enforce `incoming().createdAt == existing().createdAt` on updates for `vipInvites`, `students`, `questions`, `tests`, `revisionVault`, `tasks`, `supportTickets`, and `reportedQueries`. However, the offline sync replay loop called `setDoc(..., { createdAt: serverTimestamp(), updatedAt: serverTimestamp() })` unconditionally, replacing `createdAt` on existing documents and causing permanent `PERMISSION_DENIED` quarantine. Separately, offline-created `supportTickets` and `reportedQueries` that were resolved before reconnecting violated `allow create: incoming().status == 'open'`.
- **Systemic Fix**: Created pure `planSyncDocMutation()` to branch cleanly between `update` (`updateDoc`, preserving `createdAt`), `create` (`setDoc` with `createdAt`), and `create_then_resolve` (two-step open-create then resolve-update).

## RCA-03: Offline Auto-Logout 1-Second Effect Thrashing & Mid-Exam Kickout (P1-02)
- **Files**: `src/App.tsx`, `src/hooks/useStudentActivityTracker.ts`, `src/hooks/useStudentProctorPublisher.ts`, `src/utils/sessionAndOverrides.ts`
- **Root Cause**: `useStudentActivityTracker` updates `liveActiveSec` every 1,000ms and returns a newly allocated object each render. Because `App.tsx` listed `activityTracker`, `proctor`, and `studentProfile` directly in the offline auto-logout `useEffect` dependency array, React ran cleanup and re-executed the effect every single second. Line 712 (`offlineSinceRef.current = navigator.onLine ? null : Date.now()`) overwrote `offlineSinceRef.current` with `Date.now()` every second when offline, making continuous offline timing unreliable while churning DOM event listeners and intervals 60 times per minute. Furthermore, `shouldTriggerOfflineAutoLogout()` had no awareness of active mock exams or DEST sessions.
- **Systemic Fix**: Captured changing hook handles and exam flags in refs (`activityTrackerRef`, `proctorRef`, `activeExamTestRef`, `isDestRouteRef`, `studentProfileRef`), reduced effect dependencies to `activeStudentUid` + stable callbacks, preserved existing `offlineSinceRef.current` across re-runs, and added `isExamActive` deferral.

## RCA-04: Cross-Session React Memory Retention on Logout (P1-03)
- **Files**: `src/hooks/useLiveDataSync.ts`
- **Root Cause**: `resetSessionCollections()` only reset 3 of 16 state slices (`testDrafts`, `supportTickets`, `invitesLoaded`). When switching from Admin to Student (or between students on a shared workstation), stale arrays (`invites`, `students`, `questions`, `attempts`, `presences`, `reportedQueries`, etc.) remained in React state until overwritten by a later subscription snapshot.
- **Systemic Fix**: Consolidated all 16 state resets into `clearAllSessionState()`, invoked both by `resetSessionCollections()` and automatically inside the subscription `useEffect` whenever `!isSignedIn || !activeUid`.

## RCA-05: Strict Mode Tab-Switch Double Counting (P2-03)
- **Files**: `src/components/TcsIonTestEngine.tsx`, `src/utils/strictModeGuard.ts`
- **Root Cause**: Browsers emit both `window.blur` and `document.visibilitychange` (`hidden`) within ~5–30ms on a single tab switch. Both listeners independently executed `setStrictViolations((v) => v + 1)`, inflating violation telemetry by 2x.
- **Systemic Fix**: Shared `recordTabSwitchViolation()` gated by `shouldRecordStrictViolation(lastViolationAtMs, nowMs, 1500)` so paired browser events count as a single violation.

## RCA-06: DEST Score Loss & Premature Cutoff at Keystroke 2000 (P2-02)
- **Files**: `src/components/DestComputerSimulator.tsx`, `src/utils/destHistoryStore.ts`
- **Root Cause**: DEST typing and Computer Knowledge outcomes lived solely in component `useState`, vanishing on refresh or navigation back to Dashboard. In addition, `handleTypingChange` forced `setTypingSubmitted(true)` the moment `capped.length >= 2000`, preventing candidates from typing the final characters of passages longer than 2,000 characters or using Backspace to correct typos before submitting.
- **Systemic Fix**: Added per-student localStorage persistence (`getcgl_dest_history_v1_${uid}`) with Saved Attempts UI in both tabs, removed forced submission on character count, and displayed an explicit completion status banner while preserving timer-expiry auto-submission.
