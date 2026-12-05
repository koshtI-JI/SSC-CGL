# Group Mock Test Architecture — Path to CGL v2.5.0

The **Group Mock Test** subsystem enables 2 to 20 friends to take identical SSC CGL tests simultaneously with synchronized timers, live lobby presence, and deterministic server-evaluated leaderboards.

---

## 1. Real-Time State Machine

```mermaid
stateDiagram-v2
  [*] --> lobby: POST /api/groups (Host creates room)
  lobby --> lobby: participant:joined / ready toggled / settings updated
  lobby --> active: POST /api/groups/:code/start (Freezes questions + sets endsAtMs)
  lobby --> cancelled: Host cancels room
  active --> active: Participant submits answers (server computes score & broadcasts leaderboard)
  active --> finished: All participants submitted OR server clock >= endsAtMs
  finished --> [*]: Final room snapshot persisted to private-data/v1/groups/rooms/<code >.json
```

---

## 2. Protocol & Transport Design

- **Primary Transport**: Native WebSocket (`ws` library) mounted on the same HTTP server at `/ws/groups` (`server/groupRoomHub.ts`).
- **Client Resilience (`src/storage/groupTestClient.ts`)**:
  - Automatic exponential-backoff reconnect on transient network drops.
  - Heartbeat ping/pong to track live `connected` presence per participant.
  - REST endpoints (`/api/groups/:code`, `/ready`, `/start`, `/submit`) guarantee state mutations remain idempotent even if a WebSocket frame drops mid-flight.
- **Shareable Deep Link**:
  - Format: `https://<host>/?groupRoom=XXXX-XXXX`
  - `App.tsx` reads the `groupRoom` query parameter on startup, automatically opens the Group Mock Test panel, and pre-populates the join form.

---

## 3. Anti-Drift Timer & Fairness Controls

1. **Server-Authoritative Clock**:
   - The server records `startedAtMs` and `endsAtMs = startedAtMs + durationSec * 1000`.
   - Clients compute remaining seconds from `endsAtMs` plus a measured server-clock offset (`serverNowMs - Date.now()`), preventing local clock skew from granting extra time.
2. **Frozen Question Snapshot**:
   - All participants receive the exact same ordered question list locked when the host clicks **Start Synchronized Group Test**.
3. **Server-Side Authoritative Scoring**:
   - Clients submit only `responsesById` and `timeTakenSec`.
   - The server executes `evaluateGroupParticipantSubmission` -> `calculateTestOutcome` so clients cannot spoof scores.
4. **Deterministic Tie-Breaking**:
   - Ranks sort strictly by:
     1. `rawScore` (descending)
     2. `accuracyPct` (descending)
     3. `correctCount` (descending)
     4. `timeTakenSec` (ascending)
     5. `submittedAtMs` (ascending)
     6. `uid` (lexicographical fallback for 100% determinism)
