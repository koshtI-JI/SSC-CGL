# Feature Inventory — Path to CGL v2.5.0

Complete inventory of active, verified capabilities in Path to CGL v2.5.0.

| # | Domain | Feature | Primary Modules | Verification Status |
| --- | --- | --- | --- | --- |
| 1 | **Exam Engine** | TCS iON Simulator (Full Tier-I, Full Tier-II, Sectional, Custom) | `TcsIonTestEngine.tsx`, `examEngine.ts` | Verified (Unit + Browser) |
| 2 | **Scoring** | Deterministic scoring (`+2/-0.5`, `+3/-1`), negative loss, skip gain, correction swing, 3 accuracy metrics | `examEngine.ts`, `examEngine.test.ts` | Verified (Unit) |
| 3 | **Cutoffs** | Official Tier-I/II vs. Practice benchmark separation | `examEngine.ts`, cutoff regression tests | Verified (Unit) |
| 4 | **Post-Mortem** | Deterministic analytics + version-guarded AI commentary | `aiClient.ts`, `PostMortemModal` | Verified (Unit) |
| 5 | **Camera Policy** | Explicit `'optional' | 'required'` proctoring mode | `exam.ts`, `TcsIonTestEngine.tsx` | Verified (Unit + TS) |
| 6 | **Syllabus Tracker** | 118 bilingual (EN/HI) SSC CGL micro-topics across 9 groups (all 6 GA groups + Quant/Reasoning/English) | `syllabusTaxonomy.ts`, `SyllabusTrackerPanel.tsx` | Verified (Unit + Browser Desktop/Mobile) |
| 7 | **Topic Action Modal** | Mark as Read (`Padh Liya`), Bookmarks, Quick Revision (AI + deterministic fallback), Safe Markdown Notes & PDF links, Exact Quiz Launch | `TopicActionModal.tsx`, `safeMarkdown.ts` | Verified (Unit + Browser) |
| 8 | **Strict Topic Filtering** | Exact 3-ID (`subjectId`, `subSectionId`, `microTopicId`) matching with `hasBroadFallback: false` | `microTopicFilter.ts`, `microTopicFilter.test.ts` | Verified (Unit + Browser) |
| 9 | **Admin Syllabus Manager** | `/om` -> Edit EN/HI Markdown notes, validate PDF URLs, inspect exact topic coverage & legacy migration audit | `AdminSyllabusManagerPanel.tsx`, `AdminControlCenter.tsx` | Verified (Browser) |
| 10 | **Group Mock Tests** | Host/Join rooms (`XXXX-XXXX`), deep link `/?groupRoom=...`, live WebSocket presence, Ready toggle, synchronized server countdown, tie-broken leaderboard | `groupTestEngine.ts`, `groupRoomHub.ts`, `groupTestClient.ts`, `GroupMockTestPanel.tsx` | Verified (Unit + HTTP/WS Integration + 2-Browser Chromium) |
| 11 | **Private Repo Storage** | Backend-mediated `private-data/v1/` storage with HMAC auth, RBAC, payload secret guard, SHA concurrency, local-first queue, monotonic merge | `repositorySchemas.ts`, `repositoryDataAdapter.ts`, `githubGatewayStore.ts`, `server.ts` | Verified (Unit + Live Gateway Integration) |
| 12 | **Revision & Mistake Notebook** | Mistake tracking, re-attempts, spaced review | `StudentDashboard.tsx`, revision utilities | Verified (Existing Suite) |
| 13 | **DEST & Computer Knowledge** | 15-min typing simulator with WPM/error % thresholds + Computer Knowledge micro-topics | `DestSimulator`, `syllabusTaxonomy.ts` | Verified (Existing Suite) |
| 14 | **Network-Direct Hygiene** | Zero permanent Service Workers / Workbox in `dist/` and `dist-maintenance/`; dry-run SW cleanup generator | `vite.config.ts`, `scripts/build-*.mjs`, `scripts/check-public-privacy.mjs` | Verified (Build Gates + Chromium `getRegistrations().length === 0`) |
