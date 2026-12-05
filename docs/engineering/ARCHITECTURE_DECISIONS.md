# Architecture Decisions — Path to CGL

## ADR-001: Backward-Compatible Hybrid Authentication & Canonical UID Preservation (Phase 2)
- **Date:** 2026-12-03
- **Status:** Accepted & Implemented (Gateway + Client); Firebase Emulator Cutover Pending Approval
- **Problem:** Existing cohort students log in via Admin-provisioned Login IDs and passwords mapped to immutable Firestore UIDs (`vipInvites.id`, e.g., `damini_01`, `demo_123`). `POST /api/auth/session` trusted client-asserted `{ role, uid }` without verifying credentials, while deploying strict Firebase-only `DRAFT_firestore.rules` immediately would lock out students lacking Firebase Auth accounts.
- **Decision:** Keep the existing `vipInvites` / Login ID + PBKDF2 password flow and canonical `vipInvites.id` UIDs as primary identity, verify every `POST /api/auth/session` call server-side in [githubGatewayStore.ts](file:///g:/ssc-cgl/server/githubGatewayStore.ts) (`verifyGatewayCredentials`), sync hashed auth records (`private-data/v1/auth/admin.json`, `private-data/v1/auth/invites.json`) from [firestoreService.ts](file:///g:/ssc-cgl/src/lib/firestoreService.ts), add authenticated token renewal via `POST /api/auth/refresh`, and layer optional Firebase Google / Email sign-in ([AuthGateway.tsx](file:///g:/ssc-cgl/src/components/AuthGateway.tsx), [firebaseAuthBridge.ts](file:///g:/ssc-cgl/src/lib/firebaseAuthBridge.ts)) via `admins/{authUid}` and `authIdentities/{authUid}` without changing any canonical UID.
- **Consequences:** Existing student logins, guest rooms, XP, attempts, drafts, and revision vaults remain 100% intact. Full cloud Firestore lockdown requires provisioning/linking Firebase Auth accounts for active students and running `DRAFT_firestore.rules` in a live Firebase Emulator before production rules deployment.

## ADR-002: Server-Authoritative Group Exam Redaction & Scoring (Phase 2)
- **Date:** 2026-12-03
- **Status:** Accepted & Verified
- **Problem:** `GroupRoomHub` distributed full `lockedQuestions` (including `correctIndex`, `explanationEn`, `explanationHi`, `shortTrick`) on room create, join, start, and WebSocket broadcasts, and `TcsIonTestEngine` calculated scores client-side before submission.
- **Decision:** Sanitize every REST response and WebSocket push per recipient via `sanitizeRoomForViewer` in [groupRoomHub.ts](file:///g:/ssc-cgl/server/groupRoomHub.ts) (`correctIndex: -1` and explanations omitted until room `'completed'` or participant submitted in `'challenge'` mode, with full view retained for `'admin'` audit). Ignore client-sent `scoringConfig` in `/api/groups/:roomId/submit` and compute outcomes server-side using `room.config` + `DEFAULT_SCORING_CONFIG`. Update [TcsIonTestEngine.tsx](file:///g:/ssc-cgl/src/components/TcsIonTestEngine.tsx) to submit to the server before revealing outcomes and [GroupResultReviewView.tsx](file:///g:/ssc-cgl/src/components/GroupResultReviewView.tsx) to render a pending-reveal state until answers unlock.
- **Consequences:** Live group exam participants cannot inspect answer keys or manipulate scores via REST, WebSocket, or browser DevTools. Client-only static mode (when no gateway exists) cannot protect answers against local inspection, which is expected for purely client-held mock packs.

## ADR-003: First-Frame WebSocket Auth & Gateway HTTP Hardening (Phase 2)
- **Date:** 2026-12-03
- **Status:** Accepted & Verified
- **Problem:** `/ws/groups` accepted signed bearer tokens in URL `?token=` query strings (exposing tokens to proxy/server logs and browser history), Express lacked clickjacking/CSP/CORS restrictions, and `/api/ai/chat` permitted mid-conversation `role: 'system'` entries without rate limiting.
- **Decision:** Reject `?token=` query params with HTTP `400`, check `Origin` on WebSocket upgrade (`403`), and authenticate sockets via a 5-second first-frame `{ type: 'auth', token, roomId }` message ([server.ts](file:///g:/ssc-cgl/server.ts), [groupTestClient.ts](file:///g:/ssc-cgl/src/storage/groupTestClient.ts)). Enforce `X-Frame-Options: DENY`, `Content-Security-Policy`, origin-checked CORS, per-user rate limits (`/api/ai/chat` 30/5m, `/api/repo/doc` PUT 120/5m), and explicit `400` rejection of non-index-0 `system` roles.
- **Consequences:** Tokens stay out of URLs and logs; existing index-0 AI system prompts in [aiClient.ts](file:///g:/ssc-cgl/src/lib/aiClient.ts) remain compatible.

## ADR-004: Staged Least-Privilege Draft Firestore Rules (Phase 2)
- **Date:** 2026-12-03
- **Status:** Draft Hardened & ESLint-Verified; Not Deployed
- **Problem:** Live [firestore.rules](file:///g:/ssc-cgl/firestore.rules) has no Firebase Auth enforcement, while [DRAFT_firestore.rules](file:///g:/ssc-cgl/DRAFT_firestore.rules) contained a hardcoded admin email (`omkoshti8@gmail.com`), allowed anonymous auth across all non-group collections, exposed `settings/adminCredentials` to admins, and omitted newer V2 schema fields.
- **Decision:** Remove hardcoded admin email, add `isNonAnonymousUser()` across all private collections while keeping `/groupRooms` accessible to anonymous guest sessions scoped to their UID, block all client reads/lists of `settings/adminCredentials`, restrict student `supportTickets` updates to `resolutionAcked`/`updatedAt`, tighten `leaderboard`/`xpLedger` bounds, and align V2 `Question`, `MockTest`, `TestAttempt`, `TestDraft` validators. Keep `DRAFT_firestore.rules` unstaged for deployment until live Firebase Emulator tests pass.
- **Consequences:** Zero production risk during Phase 2; full Firestore enforcement awaits owner approval, Firebase Auth linking, and emulator validation.

## ADR-005: Local Firestore Emulator Configuration & Phased Cutover Guardrails
- **Date:** 2026-12-03
- **Status:** Configured & Type-Checked; Pending Live Emulator JAR Download Outside Sandbox
- **Problem:** Validating `DRAFT_firestore.rules` requires running `@firebase/rules-unit-testing` against a real Firestore Emulator while guaranteeing `firestore.rules` cannot be accidentally overwritten or deployed prematurely.
- **Decision:** Configure [firebase.json](file:///g:/ssc-cgl/firebase.json) and [.firebaserc](file:///g:/ssc-cgl/.firebaserc) for `total-reflector-plkqp` (`ai-studio-b4ce5a3e-d757-414c-a8c3-2f1ce12c647c`) pointing to existing `firestore.rules` by default, while loading [DRAFT_firestore.rules](file:///g:/ssc-cgl/DRAFT_firestore.rules) strictly in memory inside [tests/firestore.rules.test.ts](file:///g:/ssc-cgl/tests/firestore.rules.test.ts) (`npm run test:rules`). Enforce defensive anonymous-provider detection (`provider_id` + `firebase.sign_in_provider`) in `isNonAnonymousUser()`. Document staged linking & instant rollback in [FIREBASE_SECURITY_MIGRATION.md](file:///g:/ssc-cgl/docs/engineering/FIREBASE_SECURITY_MIGRATION.md).
- **Consequences:** Zero production mutations possible during validation; emulator tests execute cleanly via `npm run test:rules` once `cloud-firestore-emulator-v1.22.0.jar` is downloaded in a network-enabled shell.

## ADR-006: Isolated Leaf Timer Event Bus & 6-Pillar Dashboard Navigation (Phase B)
- **Date:** 2026-12-03
- **Status:** Accepted & Implemented
- **Problem:** `useStudentActivityTracker` updated React state every 1 second, triggering full-tree re-renders of `App` and `StudentDashboard`. Additionally, `TopNav` had 10+ overlapping tabs while floating error banners collided with `FloatingSupportChatWidget`.
- **Decision:** Throttle parent `setLiveActiveSec` updates to `60` seconds while dispatching a synchronous window `CustomEvent('getcgl-activity-tick')` every second consumed solely by the leaf `<LiveStudyTimeValue />` component inside `StudentDashboard.tsx`, and pause background ticks during active CBT exams (`pauseUiTicks`). Consolidate top navigation to 6 core pillars (`Today`, `Study & Syllabus`, `Group Rooms`, `Revision Vault`, `Analytics`, `Profile`) while retaining deep-links for Pending, Completed, and Leaderboard.
- **Consequences:** Zero per-second full-page re-renders and crisp viewport ergonomics across desktop and mobile without breaking any existing tab state.

## ADR-007: Deterministic Built-In Question Tagging & Non-Destructive Syllabus Bridge (Phase C)
- **Date:** 2026-12-03
- **Status:** Accepted & Implemented
- **Problem:** Built-in `STARTER_QUESTIONS` (120) and `gkBank.json` (26) lacked 3-level canonical `DEFAULT_SYLLABUS_CATALOG` IDs (`subjectId`, `subSectionId`, `microTopicId`), and legacy `student.syllabusMastery` (44 chapters) operated separately from `SyllabusTrackerPanel` (135 micro-topics).
- **Decision:** Create `src/data/canonicalStarterTags.ts` to deterministically map all 146 built-in questions to verified catalog triples at runtime without altering seed IDs, and merge legacy `syllabusMastery` non-destructively into the Overview `Dream Post & Micro-Syllabus Map` + `SyllabusTrackerPanel`. Add semantic topic resolution (`resolveSemanticTopicQuery`) and zero-dead-end custom topic sheets (`buildCustomStudyMicroTopic`).
- **Consequences:** Every built-in question participates cleanly in exact micro-topic filtering and analytics while preserving 100% of historical student mastery entries.

## ADR-008: Core Exam Pool Isolation & Deterministic MCQ Quality Gate (Phase D)
- **Date:** 2026-12-03
- **Status:** Accepted & Implemented
- **Problem:** Optional Tier-II papers (`tier2_statistics`, `tier2_finance_economics`) and qualifying `tier2_computer` items shared top-level `quant`/`ga` `SubjectKey` values and could leak into Tier-I, adaptive, or custom pools. Furthermore, AI/external pipelines clamped out-of-range `correctIndex` silently to `0`.
- **Decision:** Introduce `src/utils/sscExamIntelligence.ts` with versioned `ExamPatternConfig` (`2022`–`2026`), enforce `isCoreExamPoolQuestion` across `tier1Engine.ts`, `tier2Engine.ts`, `examEngine.ts`, and `firestoreService.ts`, and gate all AI/external MCQs through `validateQuestionBatch` rejecting invalid indices, duplicate options, arithmetic inconsistencies, and near-duplicate stems.
- **Consequences:** Optional/specialized papers never contaminate Tier-I/Paper-I scoring pools, and invalid AI MCQs are rejected cleanly rather than misgraded.

## ADR-009: SM-2 Spaced Repetition & Non-Mutating Admin Audit Trail (Phase F–G)
- **Date:** 2026-12-03
- **Status:** Accepted & Implemented
- **Problem:** `RevisionVault` showed passive lists with revealed answers, while admin edits lacked bulk workflow, pagination beyond 40 items, report dismissal without edits, and audit logging.
- **Decision:** Add optional SM-2 scheduling fields to `RevisionItemDoc`, Active Recall answer masking, 20/page pagination, and rule-based `buildAdaptiveDailyStudyPlan` (`studyCoach.ts`). Add `adminAuditTrail.ts` plus `AdminQuestionBankPanel` 25/page pagination, inline edits, bulk verification, and `dismissReportedQueryNoChange` (`firestoreService.ts`), strictly preserving historical `attempts` snapshots.
- **Consequences:** Students get spaced-repetition accountability and clear daily study actions without schema breakage; admins have full content governance without corrupting historical student scores.


