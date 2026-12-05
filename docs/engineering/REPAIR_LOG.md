# Engineering Repair Log — Path to CGL v2.5.0

Chronological log of all structural upgrades, security hardening steps, and verified QA repairs completed in the v2.5.0 engineering cycle.

---

## Phase 1 — Baseline Preservation & Public Privacy Cleanup
- Captured full pre-v2.5.0 workspace backup at `/tmp/path-to-cgl-backups/pre-v2.5.0-baseline.tar.gz`.
- Archived uploaded prompt artifact outside workspace (`/tmp/path-to-cgl-owner-private-backup/`) and removed it from `public/` so static builds contain zero internal attachments.

## Phase 2 — Canonical Domain Models & Pure Logic
- Extended `src/types/exam.ts` with `QuestionVerificationStatus` and canonical 3-ID fields (`subjectId`, `subSectionId`, `microTopicId`, `language`, `sourceReference`, `verificationStatus`, `schemaVersion`).
- Implemented 118-topic bilingual SSC CGL taxonomy (`src/utils/syllabusTaxonomy.ts`) across 9 groups including all 6 General Awareness sections.
- Implemented strict 3-ID exact micro-topic filtering, Read-vs-Mastery badge rules, rollups, and legacy ambiguous mapping analyzer (`src/utils/microTopicFilter.ts`).
- Implemented XSS-safe Markdown block parser and URL validator (`src/utils/safeMarkdown.ts`).
- Implemented deterministic Group Mock Test room engine (`src/utils/groupTestEngine.ts`) backed by canonical `calculateTestOutcome`.

## Phase 3 — Backend Gateway & Private GitHub Repository Storage
- Built `src/storage/repositorySchemas.ts`, `src/storage/repositoryDataAdapter.ts`, and `src/storage/groupTestClient.ts` with RBAC path builders, secret-payload scanning, offline-tolerant local sync queue, monotonic merge, and reconnecting WebSocket client.
- Built full-stack Express + WebSocket gateway (`server.ts`, `server/githubGatewayStore.ts`, `server/groupRoomHub.ts`) on port 3000 serving `/api/health`, `/api/auth/*`, `/api/repo/*`, `/api/groups/*`, `/ws/groups`, and Vite dev/production assets.

## Phase 4 — Full UI Integration & AI Bounded Helpers
- Added `buildDeterministicTopicRevision`, `aiGenerateTopicQuickRevision`, and `aiGenerateExactMicroTopicQuestions` in `src/lib/aiClient.ts`.
- Wired `TopicActionModal.tsx`, `SyllabusTrackerPanel.tsx`, `AdminSyllabusManagerPanel.tsx`, and `GroupMockTestPanel.tsx` into `StudentDashboard.tsx`, `AdminControlCenter.tsx`, `TcsIonTestEngine.tsx`, and `App.tsx`.

## Phase 5 — Build Tooling, Auto-Discovered Test Suite & QA Fixes
- Upgraded `package.json`, `package-lock.json`, `vite.config.ts`, `src/utils/appVersion.ts`, and `public/app-control.json` to `2.5.0`.
- Upgraded `scripts/run-all-tests.mjs` to auto-discover every `*.test.ts` file across the repository.
- Hardened `scripts/check-public-privacy.mjs` to block `private-data/` in `public/` and all `dist*` outputs.
- Resolved all 7 discovered bugs (`BUG-250-01` through `BUG-250-07`) and re-verified zero console errors, consistent `2 exact Qs` badges, persisted `Mark as Read` state across reload, 2-browser real-time WebSocket Group Mock Tests, and desktop/mobile layout integrity.

## Phase 6 — Complete Documentation Rebuild
- Rebuilt all 35 canonical documentation files across root (`README.md`, `SYSTEM_BLUEPRINT.md`, `CHANGELOG.md`), `docs/user/`, `docs/architecture/` (with Mermaid diagrams), and `docs/engineering/`.
