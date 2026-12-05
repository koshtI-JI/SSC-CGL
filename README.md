# Path to CGL (v2.5.0)

Private, invite-only SSC CGL Tier-I & Tier-II preparation workspace designed for a small private cohort (2–5 regular aspirants plus invited friends for Group Mock Tests).

## Key Capabilities (v2.5.0)

- **TCS iON CBT Exam Engine**: Authentic Tier-I (100Q, strict sectional order) & Tier-II mock simulator with bilingual EN/HI toggle, Rough Pad, Calculator, palette status tracking, zero-loss draft auto-resume, deterministic scoring (`+2 / -0.5` or Tier-II `+3 / -1`), cutoff evaluation, and Post-Mortem diagnostics.
- **Syllabus & Topic Tracker (Bilingual EN/HI)**: Three-level hierarchy (`Subject -> Sub-Section -> Micro-Topic`) covering all 6 General Awareness domains (History, Indian Polity, Geography & Environment, Indian Economy, General Science, Static GK) alongside Quantitative Aptitude, General Intelligence & Reasoning, and English Comprehension (118 active topics across 9 subject groups).
- **Interactive Topic Action Modal**:
  - **Study Topic (Padhna Hai)**: XSS-safe Markdown & PDF chapter reader, explicit `Mark as Read / Padh Liya` progress toggle (never auto-marked on open, never conflated with Mastery), and structured 9-section AI Quick Revision Summary with deterministic offline study guide fallback.
  - **Take Topic Test (Test Dena Hai)**: Strictly exact 3-ID micro-topic filtering (`subjectId + subSectionId + microTopicId`) with zero parent-subject or sibling fallback, shortfall options, and explicit `ai_generated_unverified` provenance tagging.
- **Group Mock Tests / Friends Test Room**: Synchronized Live Rooms (WebSocket `/ws/groups` presence, Ready sync, server-authoritative start & countdown timers aligned on refresh, anti-duplicate submission, canonical scoring + tie-aware Group Leaderboard) and async Challenge Mode.
- **Admin Control Center (`/om`)**: Cohort analytics, VIP invite management, live proctoring monitor, Q-Bank & PDF Ingest/Extractor, **Manage Syllabus & Notes** (Validation Dashboard, Taxonomy CRUD + soft-archive, Notes Uploader, Bulk Question Tagging & Legacy Migration Analyzer), Remote App Control, and Dev Studio.
- **Private GitHub Repository Storage Architecture**: Canonical `private-data/v1/` storage via an authenticated full-stack Express + WebSocket gateway (`server.ts`), with local IndexedDB fallback, SHA optimistic concurrency (`409 Conflict`), and zero GitHub PATs in frontend code or browser storage.
- **Network-Direct Delivery (Zero Permanent Service Worker)**: No `VitePWA`, no Workbox precaching, no `dist/sw.js`, no `manifest.webmanifest`. Remote control (`public/app-control.json`) and one-time legacy SW cleanup build (`npm run build:sw-cleanup`) remain available under explicit owner approval.

## Local Development

```bash
npm install
npm run dev
```

Starts the full-stack server (`tsx server.ts`) on `http://localhost:3000`, hosting both the Vite React SPA and `/api/*` + `/ws/groups`.

## Verification Commands

```bash
npm test                     # Auto-discovers and runs all *.test.ts suites
npm run lint                 # TypeScript strict check (tsc --noEmit)
npm run privacy:check        # Pre/post-build privacy & secret leak gate
BASE_PATH=/SSC-CGL/ npm run build
npm run build:maintenance
npm run deploy:sw-cleanup:dry-run
npm run deploy:maintenance:dry-run
```

## Documentation Index

- **User Guides**: `docs/user/` (`GETTING_STARTED.md`, `STUDENT_GUIDE.md`, `ADMIN_GUIDE.md`, `SYLLABUS_TRACKER_GUIDE.md`, `GROUP_MOCK_TEST_GUIDE.md`, `EXAM_ENGINE_GUIDE.md`, `REVISION_AND_PROGRESS_GUIDE.md`, `DEST_AND_COMPUTER_KNOWLEDGE_GUIDE.md`)
- **Architecture & Security**: `SYSTEM_BLUEPRINT.md` and `docs/architecture/` (12 Mermaid-backed design specs)
- **Engineering & Release QA**: `docs/engineering/` (12 verification, migration, security, and release readiness reports)
