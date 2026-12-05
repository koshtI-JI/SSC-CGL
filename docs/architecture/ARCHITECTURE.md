# System Architecture — Path to CGL v2.5.0

Path to CGL v2.5.0 is a **network-direct, full-stack React + TypeScript + Express + WebSocket** study platform engineered for a small private cohort (2–5 regular learners plus invited friends for Group Mock Tests).

---

## 1. Architectural Pillars

1. **Zero Permanent Service Workers**: All Workbox / VitePWA precaching and offline application-shell caches have been removed from `dist/` and `dist-maintenance/`. Fresh network responses are always authoritative.
2. **Backend-Mediated Private GitHub Storage**: The browser never holds a GitHub Personal Access Token (PAT). All reads and writes go through the Express gateway (`/api/repo/*`), which enforces session authentication, RBAC path isolation, and secret-payload scanning before reading/writing `private-data/v1/` (via either the GitHub Contents API or the local isolated gateway store in dev/test).
3. **Real-Time Group Mock Test Hub**: A dedicated WebSocket server (`/ws/groups`) plus REST endpoints (`/api/groups/*`) manage live lobbies, readiness states, synchronized server countdowns, submission scoring, and deterministic tie-broken leaderboards.
4. **Strict 3-Level Syllabus & Question Isolation**: Every syllabus topic and verified question uses canonical `(subjectId, subSectionId, microTopicId)` coordinates so exact topic tests never leak unrelated subject questions.

---

## 2. High-Level System Diagram

```mermaid
flowchart LR
  subgraph Browser["Client SPA (React 19 + Vite + Tailwind)"]
    UI["Student Dashboard / Admin Panel / TCS iON Engine"]
    Syllabus["Syllabus Tracker & Topic Action Modal"]
    GroupUI["Group Mock Test Lobby & Live Room"]
    Adapter["Repository Data Adapter + Local Sync Queue"]
    WSClient["GroupTestClient (WS + HTTP fallback)"]
  end

  subgraph Server["Express + WebSocket Gateway (server.ts :3000)"]
    AuthAPI["/api/auth/* (Signed HMAC Session Tokens)"]
    RepoAPI["/api/repo/* (RBAC + Secret Guard)"]
    GroupAPI["/api/groups/* (Room Lifecycle)"]
    GroupWS["/ws/groups (GroupRoomHub)"]
    Store["GitHubGatewayStore"]
  end

  subgraph Storage["Storage Backends"]
    GH["Private GitHub Repo (private-data/v1/*)"]
    LocalFS["Isolated Dev Store (.private-data-local/*)"]
  end

  UI --> Adapter
  Syllabus --> Adapter
  GroupUI --> WSClient
  Adapter -->|HTTPS + Bearer Token| RepoAPI
  Adapter -->|HTTPS| AuthAPI
  WSClient -->|WSS / WS| GroupWS
  WSClient -->|HTTPS| GroupAPI
  RepoAPI --> Store
  GroupAPI --> GroupWS
  Store -->|GITHUB_STORAGE_TOKEN set| GH
  Store -->|Dev/Test Fallback| LocalFS
```

---

## 3. Codebase Layer Boundaries

| Layer | Directory / Files | Responsibility |
| --- | --- | --- |
| **Pure Domain Logic** | `src/utils/examEngine.ts`, `src/utils/syllabusTaxonomy.ts`, `src/utils/microTopicFilter.ts`, `src/utils/groupTestEngine.ts`, `src/utils/safeMarkdown.ts` | Deterministic, framework-free scoring, taxonomy catalog, exact filtering, room state transitions, and XSS-safe Markdown parsing (100% unit-tested via `node:test`). |
| **Storage & Realtime Client** | `src/storage/repositorySchemas.ts`, `src/storage/repositoryDataAdapter.ts`, `src/storage/groupTestClient.ts` | Canonical path builders, payload secret guard, offline-tolerant local write queue, monotonic progress merge, and auto-reconnecting WebSocket client. |
| **Backend Gateway** | `server.ts`, `server/githubGatewayStore.ts`, `server/groupRoomHub.ts` | Session issuance, RBAC authorization, GitHub Contents API / local-FS persistence with SHA optimistic concurrency, and real-time room synchronization. |
| **UI Components** | `src/components/*`, `src/App.tsx` | Student Dashboard, Syllabus & Topic Tracker, Topic Action Modal, Admin Syllabus Manager, Group Mock Test Panel, TCS iON Exam Engine, and DEST simulator. |
| **Release & Privacy Scripts** | `scripts/run-all-tests.mjs`, `scripts/check-public-privacy.mjs`, `scripts/build-maintenance.mjs`, `scripts/build-sw-cleanup-release.mjs` | Auto-discovered test runner, zero-PII/zero-SW build gates, and isolated maintenance/cleanup dry-run generators. |
