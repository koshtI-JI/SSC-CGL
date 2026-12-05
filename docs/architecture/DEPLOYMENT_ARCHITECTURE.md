# Deployment Architecture — Path to CGL v2.5.0

Path to CGL v2.5.0 supports two complementary deployment layers: the **Full-Stack Gateway Server** (required for Private GitHub Repository Storage and live WebSocket Group Mock Tests) and optional **Static Release Artifacts** (Maintenance Mode and One-Time Legacy SW Cleanup).

---

## 1. Deployment Topology

```mermaid
flowchart LR
  subgraph Users["Cohort & Invited Friends"]
    Browser["Desktop / Mobile Browser"]
  end

  subgraph AppHost["Full-Stack Node Host (Port 3000 / Reverse Proxy HTTPS+WSS)"]
    Express["server.ts (Express + Vite Static dist/ + /ws/groups)"]
    Env["Server Env Vars (GITHUB_STORAGE_TOKEN, GATEWAY_SESSION_SECRET, ADMIN_GATEWAY_SECRET)"]
  end

  subgraph GitHub["GitHub Infrastructure"]
    PrivRepo["Private Data Repo (private-data/v1/*)"]
    Pages["GitHub Pages (Currently UNPUBLISHED / None)"]
  end

  Browser -->|HTTPS + WSS| Express
  Express --> Env
  Express -->|GitHub Contents API| PrivRepo
```

---

## 2. Production Safety Status

- **GitHub Pages (`https://koshti-ji.github.io/SSC-CGL/`)**: Kept **intentionally unpublished (`None`)**. No automated script pushes to `main`, `gh-pages`, or changes Pages settings.
- **Live Remote Data**: Neither remote GitHub repositories nor live Firestore rules are mutated during local development, testing, or dry-run builds.

---

## 3. Build Targets & Commands

| Command | Output Directory | Purpose |
| --- | --- | --- |
| `npm run dev` | Live dev server (`:3000`) | Runs `tsx server.ts` mounting Vite middleware, `/api/*`, and `/ws/groups`. |
| `npm run build` | `dist/` | Production frontend bundle (0 Service Workers, 0 Workbox). |
| `npm start` | Serves `dist/` + API + WS (`:3000`) | Production full-stack server (`tsx server.ts` with `NODE_ENV=production`). |
| `npm run build:maintenance` | `dist-maintenance/` | Standalone zero-SW maintenance landing page. |
| `npm run deploy:sw-cleanup:dry-run` | `dist-sw-cleanup-release/` | Isolated dry-run build of the one-time legacy Service Worker unregister/cache-purge release. |
| `npm run privacy:check` | Exit code `0` or `1` | Scans all build outputs and `public/` for leaks, `private-data/`, or forbidden artifacts. |
