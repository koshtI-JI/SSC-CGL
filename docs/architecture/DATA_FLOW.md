# Data Flow Architecture — Path to CGL v2.5.0

This document traces how user interactions propagate across the React UI, local persistence cache, Express gateway, WebSocket hub, and Private GitHub Repository storage.

---

## 1. End-to-End Application Data Flow

```mermaid
flowchart LR
  Action["User Action (Mark Read / Submit Test / Edit Note)"] --> Local["1. Instant Local State + Sync Queue"]
  Local --> UI["2. Immediate Optimistic UI Update"]
  Local --> API["3. Authenticated PUT /api/repo/doc"]
  API --> Valid{"4. Auth + RBAC + Secret Guard"}
  Valid -->|Pass| Persist["5. GitHub Contents API / Local Gateway FS"]
  Persist -->|200 OK + new SHA| ClearQ["6. Dequeue Sync Item + Store SHA"]
  Persist -->|409 SHA Conflict| Merge["7. Fetch Remote + Monotonic Merge + Retry"]
  Valid -->|Fail| Surface["8. Preserve Local Queue & Surface Status"]
```

---

## 2. Syllabus Read & Practice Loop

1. **Bootstrap**: On dashboard load, `App.tsx` loads the canonical 118-topic syllabus catalog (`loadSyllabusCatalog`) merged with any admin overrides from `private-data/v1/catalog/syllabus-catalog.json` and the student's progress from `private-data/v1/users/<uid>/syllabus-progress.json`.
2. **Mark as Read (`Padh Liya`)**:
   - Clicking **Mark as Read** updates in-memory state immediately, writes to the local progress cache, and enqueues a `PUT /api/repo/doc` write.
   - Across full page reloads, `GET /api/repo/doc` hydrates the persisted `isRead: true` flag and keeps progress bars synchronized.
3. **Exact Micro-Topic Practice**:
   - Opening the **Topic Action Modal** runs `selectExactMicroTopicQuestions(questions, microTopicId)` which strictly matches `question.microTopicId === microTopicId` (excluding `'rejected'` items and never falling back to broad subject pools).
   - Completing the quiz calls `calculateTestOutcome` and writes updated `practiceAttemptsCount`, `lastScorePct`, `bestScorePct`, and `lastPracticedAtMs` back into the student's syllabus progress record.

---

## 3. Group Mock Test Real-Time Flow

1. **Host Creates Room**: `POST /api/groups` creates a room in `GroupRoomHub`, generates a secure `XXXX-XXXX` code, and persists a snapshot.
2. **Friend Joins via Link**: Visiting `/?groupRoom=XXXX-XXXX` pre-fills the room code; `POST /api/groups/:code/join` registers the friend and `GroupTestClient` opens `/ws/groups?roomCode=...&uid=...`.
3. **Lobby Sync**: Ready toggles broadcast `room:state` events to all connected peers in real time.
4. **Synchronized Launch**: Host triggers `POST /api/groups/:code/start`. The server freezes the question array, stamps `startedAtMs` and `endsAtMs`, broadcasts `room:started`, and every client launches the TCS iON Exam Engine aligned to `endsAtMs - Date.now()`.
5. **Submission & Leaderboard**: Each submission (`POST /api/groups/:code/submit`) is scored server-side using the exact same canonical `calculateTestOutcome` engine, recomputing and broadcasting the tie-broken leaderboard instantaneously.
