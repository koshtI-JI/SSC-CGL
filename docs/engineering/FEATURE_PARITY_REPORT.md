# Feature Parity Report — Path to CGL v2.4.0 -> v2.5.0

This report verifies that upgrading from v2.4.0 to v2.5.0 preserved **100% of previously working capabilities** while adding all requested v2.5.0 features.

---

## 1. Preserved v2.4.0 Capabilities (Zero Regressions)

| Capability | v2.4.0 Baseline | v2.5.0 Status | Evidence |
| --- | --- | --- | --- |
| Stable Student UIDs (`damini_01`, `demo_123`) | Preserved | **Preserved** | `repositorySchemas.ts`, `App.tsx`, unit tests |
| Deterministic M1 Scoring (`6C, 8W, 1S = 8/30`) | Passing | **Passing** | `npm test` (all M1 assertions green) |
| M2 Official vs. Practice Cutoff Evaluation | Passing | **Passing** | `npm test` (all M2 assertions green) |
| M3 Strict Topic Filtering | Passing | **Upgraded to canonical 3-IDs** | `microTopicFilter.test.ts` + M3 tests green |
| M4 Camera Policy (`optional` / `required`) | Passing | **Preserved** | Type-checked + tested |
| DEST Typing Simulator & Computer Knowledge | Active | **Preserved + linked in Syllabus** | Build + existing test suite green |
| Zero Permanent Service Workers / Workbox | Enforced | **Enforced** | 0 SWs in `dist/`, `dist-maintenance/`, and Chromium |
| Privacy Check Gate (`npm run privacy:check`) | Active | **Hardened (also blocks `private-data/`)** | 71 files scanned, 0 violations |
| GitHub Pages Unpublished (`None`) | Protected | **Protected** | No remote Pages or branch mutations |

---

## 2. New v2.5.0 Capabilities Delivered

1. **Private GitHub Repository Storage Architecture** (`server.ts`, `server/githubGatewayStore.ts`, `src/storage/*`) with zero client-side PAT exposure.
2. **Complete 118-Topic Bilingual SSC CGL Syllabus & Topic Tracker** covering all 6 General Awareness groups plus Quantitative Aptitude, Reasoning, and English.
3. **Topic Action Modal** with persistent **Mark as Read (Padh Liya)** (never conflated with Mastery), AI + deterministic fallback Quick Revision, XSS-safe Markdown notes & PDF links, and exact micro-topic quiz launch.
4. **Admin Syllabus & Notes Manager** inside `/om` with live validation dashboard and legacy question migration audit.
5. **Real-Time WebSocket Group Mock Tests** verified end-to-end across two simultaneous Chromium browser sessions.
6. **Complete Documentation Rebuild** (`README.md`, `SYSTEM_BLUEPRINT.md`, `CHANGELOG.md`, `docs/user/*`, `docs/architecture/*`, `docs/engineering/*`).
