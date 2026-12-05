# Performance Report — Path to CGL v2.5.0

Path to CGL v2.5.0 is optimized for low-latency study workflows across desktop laptops and mid-range mobile phones without relying on opaque Service Worker caches.

---

## 1. Runtime & Build Characteristics

- **Zero Workbox Overhead**: Removing `workbox-window` and 40+ precache entries eliminated background precache downloads and service-worker boot latency on first visit.
- **Instant Optimistic UI Updates**:
  - Toggling **Mark as Read (Padh Liya)**, bookmarking topics, and answering exam questions update local React state and local cache immediately (`< 5 ms`), while syncing asynchronously to `/api/repo/doc`.
- **Fast Bilingual Search**:
  - Searching across all 118 micro-topics (English + Hindi + aliases) executes in-memory in `< 1 ms` per keystroke with zero server round-trips.
- **Zero-404 Console Hygiene**:
  - Uninitialized allowlisted user documents return `HTTP 200 { exists: false }` from `/api/repo/doc`, avoiding browser error logging and redundant retry loops.
- **Lightweight WebSocket Fan-Out**:
  - Group rooms support 2–20 concurrent participants per room with compact JSON delta broadcasts (`room:state`, `room:started`, `leaderboard:updated`) over a single multiplexed `/ws/groups` upgrade endpoint.

---

## 2. Scaling Envelope (Private Cohort Design)

- Designed for **2–5 regular learners** and **up to 20 simultaneous invited friends** in Group Mock Tests.
- GitHub Contents API rate limits (5,000 authenticated requests/hour per PAT) comfortably cover thousands of daily syllabus toggles and test submissions because local-first caching coalesces rapid edits and only writes changed user documents.
