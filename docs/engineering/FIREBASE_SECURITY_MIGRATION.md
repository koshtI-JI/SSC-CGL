# Firebase Security Validation, Auth Migration & Rollback Plan

**Status:** Local Preparation Complete; Pending Live Emulator Verification & Owner Cutover Approval  
**Target Firebase Project:** `total-reflector-plkqp` (Database ID: `ai-studio-b4ce5a3e-d757-414c-a8c3-2f1ce12c647c`)  
**Scope:** Non-destructive Firebase Auth linking + least-privilege `DRAFT_firestore.rules` readiness without modifying live `firestore.rules` or production data.

---

## 1. Backward-Compatible UID Preservation Model

1. **Immutable Canonical UIDs Remain Unchanged:** Existing student records across `students/{uid}`, `vipInvites/{uid}`, `attempts`, `leaderboard/{uid}`, `xpLedger`, `revisionVault`, `testDrafts`, `progressBackups`, `supportTickets`, `reportedQueries`, and `groupRooms` stay keyed under their original immutable UIDs (e.g., `damini_01`, `demo_123`).
2. **No Derived UIDs:** [authIdentityMapper.ts](file:///g:/ssc-cgl/src/utils/authIdentityMapper.ts) (`resolveAuthenticatedAppIdentity`) maps a Firebase Auth user (`authUid`) to their existing immutable `appUid` via `/authIdentities/{authUid}`. Mutable login IDs or email addresses never generate or overwrite canonical UIDs.
3. **Draft Rules Compatibility:**
   - [DRAFT_firestore.rules](file:///g:/ssc-cgl/DRAFT_firestore.rules) resolves ownership with `isOwner(studentUid)` matching either `request.auth.uid == studentUid` OR `resolvedAppUid() == studentUid` (`/authIdentities/{request.auth.uid}.appUid`).
   - `isAdmin()` validates server-managed custom claims (`admin == true` / `role == 'admin'`) or `/admins/{request.auth.uid}.active == true`. The legacy hardcoded email (`omkoshti8@gmail.com`) was removed.
   - `isNonAnonymousUser()` restricts all non-group collections to non-anonymous Firebase Auth providers while allowing anonymous guest accounts (`anonymous`) only inside `/groupRooms` scoped to their own guest UID.
   - `settings/adminCredentials` client `get`/`list` access is denied across all client roles.

---

## 2. Automated Security Test Suite

The emulator rules suite is implemented in [tests/firestore.rules.test.ts](file:///g:/ssc-cgl/tests/firestore.rules.test.ts) (`npm run test:rules`) using `@firebase/rules-unit-testing`:

- **Group 1:** Unauthenticated denial across `settings/adminCredentials`, `settings/scoring`, `questions`, `tests`, `leaderboard`, `students`, `vipInvites`, and `groupRooms`.
- **Group 2:** Anonymous user restrictions (blocked from `questions`, `tests`, `settings`, `leaderboard`, `students`; scoped strictly to own `groupRooms` participant/submission lifecycle; `isHost` escalation blocked).
- **Group 3:** Canonical student UID preservation via `/authIdentities/{authUid} -> appUid` (`damini_01` profile, scoring config, `revisionVault`, `testDrafts`).
- **Group 4:** Cross-student isolation (`damini_01` vs `demo_123` across `students`, `attempts`, unpublished `tests`, `authIdentities`, `testDrafts`).
- **Group 5:** Anti-tampering enforcement (student blocked from reading `vipInvites`/`settings/adminCredentials`, self-granting `/admins` or editing `authIdentities.appUid`, writing `questions`/`tests` published, forging `xpLedger` `admin` grants or `> 1000 XP`, spiking `leaderboard` XP/attempt counts, or self-resolving `supportTickets`).
- **Group 6:** Hardcoded email (`omkoshti8@gmail.com` without claim/`/admins`) denied admin access; `/admins` grant works for admin + `admin_preview`; student impersonating `admin_preview` denied; even admin client blocked from reading `settings/adminCredentials`.
- **Group 7:** V2 schema + optional field acceptance (`Question` 3-ID taxonomy + metadata + `verificationStatus`, `MockTest` `sectionDurationsSec`/`cameraPolicy`/`examTier`, `TestAttempt`, `TestDraft` deadlines, `Leaderboard` stats) and `hasOnly` rejection of unknown fields.

---

## 3. Non-Destructive Phased Migration Plan

### Stage 0 — Pre-Migration Verification (Local / Staging Only)
1. Download the Firestore Emulator JAR outside restricted sandbox (`setup:emulators:firestore` with Java 21 already installed) and run `npm run test:rules`. Require 100% pass across all 7 groups.
2. Export a full read-only JSON snapshot of all Firestore collections (`students`, `vipInvites`, `attempts`, `leaderboard`, `xpLedger`, `questions`, `tests`, `tasks`, `supportTickets`, `reportedQueries`, `settings`).

### Stage 1 — Provision Admin & Identity Links (Zero Destructive Edits)
1. Provision owner Firebase Auth account(s) (Google Sign-In or Email/Password).
2. Using Firebase Admin SDK (server-side only), create `/admins/{ownerAuthUid}` (`active: true`, `adminId: 'admin'`) and/or set custom claim `{ admin: true }`.
3. For each active cohort student (`vipInvites/{studentUid}`), provision/link their Firebase Auth account and write `/authIdentities/{studentAuthUid}` mapping `appUid` -> immutable `vipInvites.id` (`buildStagedStudentMigrationPlan()` in `authIdentityMapper.ts`), keeping all existing `students/{studentUid}` documents untouched.
4. Ensure gateway auth rosters (`private-data/v1/auth/admin.json`, `private-data/v1/auth/invites.json`) are synced on the Node gateway so login verification continues seamlessly once client reads to `vipInvites`/`settings/adminCredentials` are locked down.

### Stage 2 — Auth Adoption & Soft Verification Window
1. Verify each student can sign in cleanly (Google/Email Firebase link or gateway-backed Login ID + Password) while verifying `students/{appUid}`, XP, `attempts`, `revisionVault`, and guest group rooms behave identically.
2. Confirm `/om` Admin Console signs in via Firebase Auth `/admins/{authUid}` grant cleanly before rules cutover.

### Stage 3 — Controlled Rules Cutover (Owner Approval Required)
1. Back up current live `firestore.rules` explicitly (already preserved at `firestore.rules`).
2. Only after Stages 0–2 succeed and owner explicitly approves, apply the validated `DRAFT_firestore.rules` to `ai-studio-b4ce5a3e-d757-414c-a8c3-2f1ce12c647c`.
3. Immediately smoke-test: student login (`damini_01`), mock submission, XP update, leaderboard read, admin console `/om`, and anonymous guest room join/submit.

---

## 4. Instant Rollback Plan

Because zero documents, UIDs, or historical records are renamed or deleted during Stages 1–3:
1. **Immediate Rules Rollback (< 30 seconds):** Keep the untouched baseline `firestore.rules` ready (`firebase deploy --only firestore:rules` or Firebase Console Rules History -> Restore previous revision) to revert rules behavior immediately if any legitimate client query fails after cutover.
2. **Granular Identity Rollback:** Setting `active: false` on any `/authIdentities/{authUid}` or `/admins/{authUid}` doc immediately revokes that mapping without deleting student data.
3. **Zero Data Recovery Needed:** Canonical student data (`students/{uid}`, `attempts`, `leaderboard`, `xpLedger`, `revisionVault`) is never mutated during cutover, so rollback restores client availability immediately with zero data loss.
