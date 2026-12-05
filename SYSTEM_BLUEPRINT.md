# Path to CGL — System Blueprint (v2.5.0)

## 1. System Overview

Path to CGL is a private SSC CGL study and examination platform serving a small invite-only cohort. Version 2.5.0 introduces a canonical Private GitHub Repository Storage gateway, a three-level bilingual Syllabus & Topic Tracker with strict exact micro-topic testing, an Admin Syllabus & Notes Manager, and real-time WebSocket Group Mock Tests while preserving all v2.4.0 exam engine, analytics, DEST simulator, and zero-Service-Worker guarantees.

```mermaid
flowchart LR
  UI[React 19 + Vite SPA] --> Adapter[RepositoryDataAdapter & GroupTestClient]
  Adapter -->|HTTPS Bearer + Idempotency| GW[Express Gateway server.ts :3000]
  Adapter -->|WebSocket /ws/groups| Hub[GroupRoomHub]
  Adapter -->|Local-First Cache| IDB[(IndexedDB / LocalStorage)]
  GW -->|GITHUB_STORAGE_TOKEN env only| GH[(Private GitHub Repo private-data/v1)]
  GW -->|Dev/Fallback Mode| FS[(.private-data-local/private-data/v1)]
  Hub --> GW
```

## 2. Core Architectural Invariants

1. **Zero Secrets in Frontend**: `GITHUB_STORAGE_TOKEN`, `GATEWAY_SESSION_SECRET`, and `ADMIN_GATEWAY_SECRET` exist strictly in server runtime environment variables. Frontend code never accesses or stores GitHub PATs.
2. **Honest Storage Backend Reporting**: `/api/health` and UI status badges explicitly distinguish `github_private_repo` (live GitHub Contents API), `local_gateway_fs` (local server filesystem), and `local_only` (browser cache).
3. **Deterministic Exam Scoring**: `src/utils/examEngine.ts` (`calculateTestOutcome`) is the single authoritative scoring engine shared across individual mocks, micro-topic tests, and server-evaluated Group Mock Tests.
4. **Strict 3-ID Micro-Topic Isolation**: Micro-topic tests filter strictly by `subjectId === selected.subjectId && subSectionId === selected.subSectionId && microTopicId === selected.microTopicId`. No parent-subject or sibling fallback is permitted.
5. **Network-Direct Delivery**: Zero permanent Service Worker or Workbox precaching in `dist/` or `dist-maintenance/`.
6. **Production Safety**: GitHub Pages (`https://koshti-ji.github.io/SSC-CGL/`) remains unpublished until explicit owner release approval.

## 3. Canonical Module Map

| Layer | Key Files | Responsibility |
| --- | --- | --- |
| Entry & Routing | `src/main.tsx`, `src/App.tsx`, `src/utils/appRoutes.ts` | Session restore, `/om` admin isolation, `/dest-simulator`, `?groupRoom=` invite parsing |
| Full-Stack Server | `server.ts`, `server/githubGatewayStore.ts`, `server/groupRoomHub.ts` | Signed HMAC-SHA256 sessions, `/api/repo/*` gateway with SHA concurrency, `/api/groups/*` + `/ws/groups` |
| Storage & Schemas | `src/storage/repositorySchemas.ts`, `src/storage/repositoryDataAdapter.ts`, `src/storage/groupTestClient.ts` | Path allowlist & RBAC, payload secret blocking, local-first sync queue, monotonic progress merge |
| Syllabus Engine | `src/utils/syllabusTaxonomy.ts`, `src/utils/microTopicFilter.ts`, `src/utils/safeMarkdown.ts` | 118-topic 3-level EN/HI taxonomy, strict 3-ID filter, rollup progress, XSS-safe Markdown/PDF validator |
| Group Engine | `src/utils/groupTestEngine.ts` | Room state machine, secure 8-char room codes, authoritative countdowns, canonical scoring & tie ranking |
| Exam & Analytics | `src/utils/examEngine.ts`, `src/utils/tier1Engine.ts`, `src/utils/tier2Engine.ts`, `src/utils/cutoffEvaluator.ts` | CBT scoring, Tier-I/II assembly, cutoff benchmarks, Post-Mortem diagnostics |
| Student UI | `src/components/StudentDashboard.tsx`, `SyllabusTrackerPanel.tsx`, `TopicActionModal.tsx`, `GroupMockTestPanel.tsx`, `TcsIonTestEngine.tsx` | Dashboard, Syllabus Tracker, Notes Reader, Group Test Lobby, CBT Exam Engine |
| Admin UI | `src/components/AdminControlCenter.tsx`, `AdminSyllabusManagerPanel.tsx`, `AdminAppControlPanel.tsx` | Cohort ops, Q-Bank, Manage Syllabus & Notes, Bulk Legacy Tagging, Remote Control |
| Quality Gates | `scripts/run-all-tests.mjs`, `scripts/check-public-privacy.mjs`, `scripts/deploy-sw-cleanup.mjs` | Auto-discovered `*.test.ts` suite, privacy/secret scanner, dry-run release staging |
