# Offline Behavior, Sync Queue & Recovery — Path to CGL v2.5.0

Path to CGL v2.5.0 intentionally uses a **network-direct architecture** with **zero permanent Service Workers** and **zero Workbox application-shell precaching**, paired with an **application-level local-first write queue** for learner study progress.

---

## 1. Why Permanent Service Workers Were Removed

Previously, Workbox precaching caused stale app shells to stay active indefinitely on student devices even after GitHub Pages was intentionally unpublished for maintenance or security updates.

In v2.5.0:
- `dist/` and `dist-maintenance/` contain **0 Service Workers**, **0 Workbox runtimes**, and **0 `manifest.webmanifest` precache manifests**.
- An isolated **SW Cleanup Release** script (`npm run deploy:sw-cleanup:dry-run`) is available solely as a one-time owner-approved release to unregister legacy Service Workers and purge legacy Cache Storage on older devices.
- Remote control polling (`public/app-control.json`) operates with `cache: 'no-store'` and never forces a reload while a student is actively inside an exam or DEST typing session.

---

## 2. Local-First Data Queue & Conflict Recovery

```mermaid
sequenceDiagram
  participant User as Student Browser
  participant Local as LocalStorage Sync Queue
  participant GW as Express Gateway (/api/repo/doc)

  User->>Local: Toggle "Mark as Read" or Finish Topic Quiz
  Local-->>User: Instant UI confirmation (zero lag)
  Local->>GW: Flush queued PUT /api/repo/doc
  alt Network offline / transient 5xx
    GW--xLocal: Request fails
    Local->>Local: Retain item in retry queue (persisted across reload)
    Note over Local: Auto-flushes on next online event or app boot
  else 409 SHA Conflict (Multi-device edit)
    GW-->>Local: 409 + latest remote document
    Local->>Local: Run monotonic merge (max attempts, max bestScore, sticky read)
    Local->>GW: Retry PUT with latest SHA
    GW-->>Local: 200 OK
  else 200 OK
    GW-->>Local: 200 OK + new SHA
    Local->>Local: Mark item synced
  end
```

---

## 3. Exam Session Crash Recovery

- In-progress TCS iON exam answers and remaining time are checkpointed locally in the browser during active tests.
- In synchronized Group Mock Tests, reconnecting to `/ws/groups` immediately restores the authoritative server room state (`room:state`) and real-time remaining countdown (`endsAtMs`) without losing participant identity.
