# Path to CGL — Next-Phase Implementation Status & Acceptance Matrix

**Programme**: All-In-One Improvement & Admin Dev Studio Implementation Specification
**Development Branch**: `repair/path-to-cgl`
**Production Status**: Untouched (`https://koshti-ji.github.io/SSC-CGL/` unchanged; `main` untouched; zero production Firestore writes; `firestore.rules` / `DRAFT_firestore.rules` undeployed)

---

## 1. Milestone Completion Matrix (M0 – M12)

| Milestone | Scope | Status | Verification Commit / Evidence |
| --- | --- | --- | --- |
| **M0** | Safe checkpoint, rollback archive (`/tmp/path-to-cgl-backups/pre-next-phase-baseline.tar.gz`), branch guard | **COMPLETE** | `c222466` (tag `m0-baseline`) |
| **M1** | Scoring & Post-Mortem correctness (6/8/1 => `8/30`, 3 accuracy rates, skip savings vs conversion swing, AI numeric authority & sanitizer, cache versioning) | **COMPLETE** | `965689a` + `examEngine.test.ts`, `aiClient.test.ts`, Playwright `r2-exam-postmortem.png` |
| **M2** | Cutoff benchmarks & assessment-type-aware feedback (official full-mock tier/category/year matching vs practice-only sectional/topic feedback) | **COMPLETE** | `c4d9098` + `cutoffEvaluator.test.ts`, `studyCoach.test.ts`, `platformConfig.test.ts` |
| **M3** | Strict Smart Topic filter (removed cross-topic GA fallback across static/Firestore/AI paths + Admin Topic-Tag Quality Diagnostic) | **COMPLETE** | `31d9f71` + `staticGkBank.test.ts`, `syllabusCatalog.test.ts` |
| **M4** | Camera proctoring enforcement (Admin required/optional policy, pre-start block, live `onended`/mute pause & timer freeze, restore resume, event log) | **COMPLETE** | `9afa6a3` + `cameraPolicy.test.ts` |
| **M5** | Typed assessment categories (`tier1_full_mock`, `tier2_full_mock`, `sectional`, `smart_topic`, `adaptive_drill`, `focus_booster`, `revision_test`, `custom_practice`, `dest`, `computer_knowledge`, `other`) & normalized revision history percentages | **COMPLETE** | `ad1038d` + `revisionHistory.test.ts`, `cutoffEvaluator.test.ts` |
| **M6** | Leaderboard profile photos via stable UID join, initials fallback, weighted accuracy (preserving legacy `Legacy Avg`), normalized `bestScorePercent` ranking, Firestore 10-key whitelist compliance | **COMPLETE** | `0f9c304` + `examEngine.test.ts`, Playwright `r2-student-profile-lb.png` |
| **M7** | Qualifying large full-mock 90% badge (`Precision 90 · Full Mock Ace`, configurable `minFullMockQuestions` default `90`, deterministic idempotent unlock, Profile showcase) | **COMPLETE** | `6cb47f0` + `studentAnalyticsEngine.test.ts`, Playwright `r2-student-profile-lb.png` |
| **M8** | Admin Dev Studio Editor upgrade (branch picker blocking `main`/`master`, folder tree, multi-tab dirty guards, syntax viewer, find/replace, unified/split diff, CAS SHA commit, scoped non-secret drafts, memory-only PAT, lazy-loaded) | **COMPLETE** | `ee4f61b` + `githubCodeEditor.test.ts` |
| **M9** | AI Developer Assistant, Retrieval Project Brain, 7 bounded logical roles, Learning Levels, Approval Inbox (`Approve Patch for PR` / `Reject with Reason` / locked `Deploy to Production`), and Admin Operations & Engineering Health Overview | **COMPLETE** | `ffe14df` + `projectBrain.test.ts`, `aiDevOrchestrator.test.ts`, Playwright `r2-admin-devstudio.png` |
| **M10** | Conservative daily & manual GitHub Actions health/verification workflows (`.github/workflows/health-check.yml`, `.github/workflows/dev-task-verify.yml`) + honest In-App Health Monitor card | **COMPLETE** | `db0ebf6` |
| **M11** | Full integration & regression verification (30 test suites / 171 unit tests, `tsc --noEmit`, Firestore rules lint, dual Vite builds, Playwright E2E desktop `1440x900` + mobile `390x844`; caught & fixed `NaN:NaN` Study Time edge case on legacy attempts) | **COMPLETE** | Verified post-fix (`examEngine.ts` + `examEngine.test.ts`) |
| **M12** | Isolated non-production preview guidance, verified clean source ZIP (secrets & student reports excluded), and complete 9-document engineering pack under `docs/engineering/` | **COMPLETE** | Current final delivery |

---

## 2. Acceptance Criteria Verification (1 – 14)

1. **6/8/1 Scoring & Post-Mortem**: Verified in unit tests and real Chromium (`8 / 30`, `Attempted Accuracy 42.9%`, `Overall 40%`, `Solved 93.3%`, `-4` leakage, `+2` saved by skipping 4 wrong, `+10` swing if 4 wrong corrected).
2. **AI Numeric Authority**: Authoritative numbers always copied from deterministic engine; misleading skip-swing copy stripped by regex guard (`aiClient.ts`); cache key versioned (`pm_v2|...`).
3. **Sectional/Topic Cutoff Isolation**: Confirmed in Chromium (`Sectional Progress · Sectional Test`, `Focused Practice · No Official Cutoff Applied`).
4. **Strict History Smart Topic**: Verified in `staticGkBank.test.ts` and `syllabusCatalog.test.ts` — History returns only History or reports shortfall/empty error; zero cross-topic GA fallback; generic GA/GK remains available.
5. **Required Camera Policy**: Verified in `cameraPolicy.test.ts` — denied camera blocks launch, `onended`/mute pauses and freezes timer, restored track resumes remaining time, optional and legacy tests default to optional.
6. **Typed Revision History**: Verified in `revisionHistory.test.ts` and `cutoffEvaluator.test.ts` — distinguishes all 11 assessment kinds (`tier1_full_mock`, `tier2_full_mock`, `sectional`, `smart_topic`, `adaptive_drill`, `focus_booster`, `revision_test`, `custom_practice`, `dest`, `computer_knowledge`, `other`) and normalizes percentages across different `maxScore` values.
7. **Leaderboard Photos & Weighted Stats**: Verified in `examEngine.test.ts` and Chromium — UID-only join, `<img>` + initials fallback, weighted accuracy, normalized `bestScorePercent`, single-row Damini (`damini_01`) / Demo (`demo_123`).
8. **90% Full-Mock Badge**: Verified in `studentAnalyticsEngine.test.ts` and Chromium Profile view — unlocks idempotently only on completed qualifying large full mocks (`>= 90%`).
9. **Dev Studio Editor Security**: Verified in `githubCodeEditor.test.ts` — memory-only PAT cleared on logout/unmount, protected branches blocked, stale SHA conflict detected, `.env`/key/secret drafts blocked.
10. **Bounded AI Assistant & Approval Gates**: Verified in `aiDevOrchestrator.test.ts` and Chromium — generates plans/reviews, requires explicit development branch authorization before PR approval, and keeps `Deploy to Production` permanently disabled.
11. **Project Brain Integrity**: Verified in `projectBrain.test.ts` — 12 source-linked verified entries, secrets/PII blocked, AI outputs remain `proposed` until explicit Admin verification.
12. **Automated Quality Gates**: All 30 test files (`171/171`), `tsc --noEmit` (`0` errors), `eslint firestore.rules DRAFT_firestore.rules` (`0` errors), `npm run build` (`0` warnings), and `BASE_PATH=/SSC-CGL/ npm run build` (`0` warnings) pass.
13. **Zero Production Side Effects**: Zero writes to production Firestore, zero rules deployments, `main` branch untouched, zero `gh-pages` deployments.
14. **Isolated Preview, Clean Source ZIP & Docs**: Live AI Studio non-production preview URLs, local preview steps, verified clean source ZIP, and complete 9 engineering docs delivered in `docs/engineering/`.

---

## 3. Workspace Git State & Clean Archive Verification

- **Git Metadata Status**: `.git` is absent in the resumed container filesystem (`git rev-parse --is-inside-work-tree` returns `not a git repository`). No commits were fabricated and `git init` was not run; historical hashes (`c222466`..`db0ebf6`) reflect checkpoints recorded prior to container snapshot resume.
- **Formatting / Conflict Check**: Verified `0` merge conflict markers (`<<<<<<<`/`=======`/`>>>>>>>`) across `src/`, `docs/`, and `.github/`, and `0` trailing whitespace lines across `src/` and `.github/`.
- **Safe Backup & Clean Source ZIP**:
  - Workspace backup: `/tmp/path-to-cgl-backups/current-workspace-backup.tar.gz`
  - Verified clean source ZIP: `/tmp/path-to-cgl-backups/path-to-cgl-source-clean.zip` (excludes `node_modules/`, `dist/`, `dev-dist/`, `.aistudio/`, `.env*`, `reports/` private student backups/reports, `public/assets/aistudio/`, and `firebase-applet-config.json`; content-scanned for zero secrets/API keys).

---

## 4. Remote Shutdown & Intelligent PWA Update System (Features A – G)

**Status**: **COMPLETE (Development Workspace & Isolated Preview Only — Production Remains Unpublished)**

| Feature | Scope | Status | Verification Evidence |
| --- | --- | --- | --- |
| **Feature A** | Typed `public/app-control.json` (`ACTIVE` / `MAINTENANCE` / `DISABLED`), strict parser/sanitizer, `no-store` cache-busted fetch, offline lock persistence (`getcgl_remote_control_state_v1`), optional disabled-by-default `strictOnlineLease`, `RemoteControlScreen` | **COMPLETE** | `remoteControl.test.ts`, `appVersion.test.ts`, Playwright `pwa-r2-maint-gate.png` & `pwa-r2-maint-mobile.png` |
| **Feature B** | Server-authoritative authorization boundary (`evaluateControlWriteAuthorization` rejecting students & frontend-only Admin writes) + owner-only `.github/workflows/app-control.yml` (`workflow_dispatch`, built-in `GITHUB_TOKEN`, blocks `main`/`master`/`gh-pages`) | **COMPLETE** | `remoteControl.test.ts` + `.github/workflows/app-control.yml` |
| **Feature C** | Custom Workbox `injectManifest` Service Worker (`src/sw.ts`) + `usePwaController.ts` + 5-point protected-session update guard (`activeExamOpen`, `isDestActive`, `hasUnsavedQuestionEdit`, `hasUnsavedCodeEdit`, `hasCriticalLocalWritePending`) + 60s anti-reload-loop guard + `PwaUpdateBanner` fallback | **COMPLETE** | `pwaUpdateGuard.test.ts` + Playwright `/SSC-CGL/` migration test |
| **Feature D** | Scoped cache cleanup (`src/utils/cacheCleanup.ts`) deleting only obsolete Path to CGL caches while preserving active cache, fonts caches, unrelated same-origin apps, `localStorage`, and `IndexedDB` | **COMPLETE** | `cacheCleanup.test.ts` + real Chromium migration (`oldPrecacheDeleted: true`, `unrelatedCacheKept: true`, `localStorageIntact: true`, `indexedDbIntact: true`) |
| **Feature E** | Emergency Maintenance-Only Release Mode (`src/MaintenanceApp.tsx`, `npm run build:maintenance` -> `dist-maintenance/`, exact `/SSC-CGL/` scope, `34.95 kB` entry, zero student/Firebase/question-bank code) + verified standalone release ZIP | **COMPLETE** | `/tmp/path-to-cgl-backups/path-to-cgl-maintenance-release.zip` (SHA-256 `46c889b311c25991c821dafd1a38603e0e52364cc1e7369390864dc77100966b`) + Playwright `pwa-r2-migration-maint.png` & `pwa-r2-migration-reactivated.png` |
| **Feature F & G** | Lazy-loaded Admin `App & PWA` panel (`src/components/AdminAppControlPanel.tsx`) with live diagnostics, safe update controls, JSON payload validator, workflow link, and local UI preview modal | **COMPLETE** | Playwright `pwa-admin-desktop.png` & `pwa-admin-mobile.png` |
| **Verification & Docs** | `33` test suites (`184/184` tests), `tsc --noEmit` (`0` errors), 3 Vite builds (`root`, `/SSC-CGL/`, `maintenance`), real Chromium SW migration E2E, and 6 engineering docs (`PWA_REMOTE_CONTROL.md`, `PWA_UPDATE_STRATEGY.md`, `PWA_MIGRATION_LIMITATIONS.md`, `PWA_TEST_REPORT.md`, `OWNER_ACTIONS.md`, `NEXT_PHASE_STATUS.md`) | **COMPLETE** | `docs/engineering/PWA_TEST_REPORT.md` |
