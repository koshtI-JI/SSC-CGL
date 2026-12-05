# PATH TO CGL v2.4.0 — Security Audit & Remaining Open Issues

- **Date**: 2026-11-19
- **Live Production Firestore Rules (`firestore.rules`)**: **UNTOUCHED & NOT DEPLOYED** (per owner safety constraint).
- **Overall P0 Status**: **STAGED IN CODEBASE — LIVE CUTOVER EXPLICITLY UNRESOLVED PENDING OWNER FIREBASE CONSOLE & JDK 17+ EMULATOR VERIFICATION**.

---

## 1. Explicitly Open / Unresolved Critical Security Issue

### P0 (`EXT-SEC-01`) — Live `firestore.rules` Still Permits Unauthenticated Collection Access — **UNRESOLVED (LIVE CUTOVER PENDING)**

**What Was Implemented & Verified in Code (Staged Migration Ready)**:
1. **Firebase Authentication SDK Integration (`src/lib/firebase.ts`)**:
   - Exported `auth = getAuth(app)` alongside `db`.
   - Upgraded `handleFirestoreError()` with structured `FirestoreErrorInfo.authInfo` (`userId`, `email`, `emailVerified`, `isAnonymous`, `tenantId`, `providerInfo`) without leaking credentials.
2. **Pure Immutable Identity Mapper (`src/utils/authIdentityMapper.ts` + `src/utils/authIdentityMapper.test.ts`)**:
   - Maps Firebase Auth UID -> preserved immutable Path to CGL student UID (`damini_01`, `demo_123`, etc.) via server/admin-managed `/authIdentities/{authUid}`.
   - **NEVER derives immutable UIDs from mutable `loginId` or email strings.**
   - **Blocks client-side admin privilege escalation**: requires server-verified custom claim (`admin: true` or `role: 'admin'`) or server/owner-managed `/admins/{authUid}` grant with `active: true`.
3. **Staged Frontend Auth Bridge (`src/lib/firebaseAuthBridge.ts`, `src/components/AuthGateway.tsx`, `src/App.tsx`)**:
   - Added non-blocking Firebase Google Popup (`signInWithPopup`) + Email/Password (`signInWithEmailAndPassword`) sign-in options on both `/` (Student) and `/om` (Admin) routes alongside existing custom login forms so zero students or admins are locked out prior to cutover.
   - Wired `signOutFirebaseAuth()` into both manual logout and offline auto-logout in `src/App.tsx`.
4. **Hardened `DRAFT_firestore.rules` & `firebase-blueprint.json`**:
   - Added `/admins/{authUid}` and `/authIdentities/{authUid}` with strict admin-only writes (`allow update` enforces immutable `appUid`).
   - Added `resolvedAppUid()` and `isOwner(studentUid)` so authenticated students seamlessly own all existing records under preserved UIDs (`damini_01`, `demo_123`) without rewriting historical collections.
   - Added `leaderboard/{studentUid}` single-write increment guardrails (`testsAttempted` monotonic `+0..+1`, `totalXp <= existing + 5000`) and immutable `attempts`, `responses`, and `xpLedger` documents.
   - Removed deprecated `currentPassword` from `firebase-blueprint.json` (`VipInvite`) and strictly rejected it in `DRAFT_firestore.rules`.
   - Verified static rules lint: `npx eslint firestore.rules DRAFT_firestore.rules` -> **PASS (0 errors)**.

**Why P0 Remains Explicitly UNRESOLVED**:
1. **Live `firestore.rules` was intentionally NOT deployed**: Deploying `DRAFT_firestore.rules` before Firebase Authentication providers and `/admins/{authUid}` + `/authIdentities/{authUid}` mapping documents are provisioned in Firebase Console would immediately lock out existing custom-ID sessions.
2. **Local Firestore Emulator Could Not Run Here (Honest Disclosure)**: `firebase` CLI (`15.34.1`) is installed in this container, **but Java (`java`) is not installed (`java: not found`)**, so runtime Firestore Emulator rule tests could not execute in this environment. They MUST be run on a JDK 17+ workstation or CI runner prior to live cutover.

---

## 2. Full Collection-by-Collection Firestore Security Audit

| Collection / Subcollection | Live `firestore.rules` (Current) | Staged `DRAFT_firestore.rules` (Post-Cutover) | Residual Architectural Note |
|---|---|---|---|
| `/admins/{authUid}` | Not present | Get own/admin; list/write admin-only | Prevents client-side privilege escalation |
| `/authIdentities/{authUid}` | Not present | Get own/admin; write admin-only; `appUid` immutable | Preserves `damini_01` & `demo_123` without deriving UID from `loginId` |
| `/users/{uid}` | Not present | Get own/admin; list/write admin-only | Supports role docs safely |
| `/settings/scoring`, `/settings/platformConfig` | Unauthenticated read/write | Signed-in read; admin-only write | Protected |
| `/settings/adminCredentials` | Unauthenticated read/write | **Admin-only read & write**; no delete | Legacy hash gate retired post-cutover |
| `/vipInvites/{inviteKey}` | Unauthenticated read/write; allows `currentPassword` | **Admin-only read/write/delete**; `currentPassword` strictly prohibited | Backup-first purge of live `currentPassword` fields required before cutover |
| `/students/{studentUid}` | Unauthenticated read/write | Owner (`resolvedAppUid()`) or admin; no delete | Preserves `damini_01` / `demo_123` |
| `/students/{studentUid}/revisionVault/{qId}` | Unauthenticated | Owner or admin read/delete; owner-only write | Protected |
| `/students/{studentUid}/testDrafts/{testId}` | Unauthenticated | Owner or admin read/delete; owner-only write | Protected |
| `/progressBackups/{backupId}` | Unauthenticated | Owner or admin read/write; delete forbidden | Non-deletable permanent backup |
| `/leaderboard/{studentUid}` | Unauthenticated | Signed-in read; owner/admin write with monotonic/delta bounds | **Medium residual**: true anti-cheat XP/leaderboard calculation should eventually move to Cloud Functions |
| `/questions/{questionId}` | Unauthenticated | Signed-in read; admin-only write | **Medium residual**: client-side exam grading currently reads `correctIndex`; hiding answer keys requires server-side grading Cloud Function |
| `/corrected_questions_bank/{questionId}` | Unauthenticated | Signed-in read; admin-only write | Same answer-key architectural caveat as `/questions` |
| `/tests/{testId}` | Unauthenticated | Signed-in read (published or own); student create only `published == false`; admin update/delete | Protected |
| `/attempts/{attemptId}` & `/responses/{qId}` | Unauthenticated | Owner or admin read; owner create; **update & delete forbidden** | Immutable exam audit trail |
| `/tasks/{taskId}` | Unauthenticated | Signed-in read; admin-only write/delete | Protected |
| `/xpLedger/{entryId}` | Unauthenticated | Owner or admin read; owner create only `test`/`quiz_reward`; **immutable** | Protected |
| `/presence/{studentUid}` | Unauthenticated | Owner or admin read/write/delete | Protected |
| `/proctorRooms/{studentUid}` & `/candidates/{id}` | Unauthenticated | Owner or admin read/create; admin delete | Protected |
| `/sessionLogs/{sessionId}` | Unauthenticated | Owner or admin read/write; admin delete | Protected |
| `/supportTickets/{ticketId}` | Unauthenticated | Owner or admin read/write; create forces `status == 'open'`; admin delete | Protected |
| `/reportedQueries/{reportId}` | Unauthenticated | Owner or admin read; owner create (`open`); admin-only update/delete | Protected |

---

## 3. Legacy `currentPassword` Backup-First Purge Plan

- **Codebase Status**: Zero code paths write `currentPassword` (`firestoreService.ts` strips it on write and only flags `legacyPlaintextDetected` on read; `localFallbackStore.ts` strips it on hydration/export/import; Admin UI/exports/logs/AI memory never expose plaintext passwords).
- **Live Firestore Action Required (Non-Destructive, Owner-Executed)**:
  1. Export a timestamped encrypted/local backup of `/vipInvites/*` (excluding publishing to git).
  2. Verify every active invite doc has a valid `passwordHash` (`pbkdf2_v1$...` or legacy SHA-256).
  3. Run a targeted Admin SDK update using `FieldValue.delete()` ONLY on `currentPassword` fields across `/vipInvites/*` — never deleting invite docs or student records.
  4. Verify zero `currentPassword` keys remain before deploying `DRAFT_firestore.rules`.

---

## 4. Verified Hardened Security Controls
- **Admin Fail-Closed First-Time Setup**: Verified (`getAdminCredentialsStatus()` blocks setup whenever offline/unreachable/quota-limited).
- **Salted PBKDF2-HMAC-SHA256 (`100,000` iterations) + Legacy SHA-256 Compatibility**: Verified (`passwordHash.test.ts`).
- **Strict Fallback Error Classification**: Hardened in `src/utils/localFallbackStore.ts` — `aborted`, `failed-precondition`, `permission-denied`, `unauthenticated`, `auth/*`, `invalid-argument`, and schema errors NEVER fall back silently to local storage.
- **Public Asset Privacy Gate**: Automated pre/post-build scanner (`scripts/check-public-privacy.mjs`) blocks leaked prompts, student PII/backups, password hashes, AI keys, GitHub tokens, and service-account keys.
- **Browser AI Keys Operational Risk (Optional Owner Upgrade)**: Optional user-supplied AI keys stored in `localStorage` remain visible to that local browser user; moving AI calls behind an authenticated server proxy remains an optional future upgrade.
