# Group Exam Multiplayer Validation Report — Path to CGL (v2.6.0)

## 1. End-to-End Lifecycle & State Machine
Supported room statuses: `created` → `waiting` → `running` → `finished` / `cancelled`.
Supported participant states: `joined` → `ready` → `in_progress` → `submitted` / `auto_submitted` / `disconnected`.

## 2. Critical Requirements Verified
1. **Reliable Submission Without Permission Errors**:
   - Registered students and one-time guests submit through the server-authoritative endpoint (`POST /api/groups/:roomId/submit`) with server-side grading, atomic state update, and `isSubmitting` double-click protection.
   - Client Firestore mirror (`syncGroupSubmissionToFirestore`) runs non-blockingly so any Firestore client rule mismatch can never stall the "Confirm & Submit" transition to the Result & Review screen.
2. **Mandatory Ready Check & Strict Host Start Gate**:
   - Every joined participant (registered or guest) lands in the **Waiting Lobby** showing live `Ready` / `Not Ready` indicators.
   - A guest joining a `waiting` room NEVER auto-launches into the exam screen; they remain in the synchronized lobby until they click **Ready** AND the Host starts the exam.
   - The Host's **Start Test** button stays disabled whenever even one participant is not Ready.
   - Once 100% of participants are Ready and the Host clicks **Start Test**, the room transitions to `running` with a shared `startedAtMs` / `endsAtMs` deadline broadcast over WebSocket + polling + Firestore listener so all clients enter the exam simultaneously with synchronized timers.
3. **One-Time Sandboxed Guest Access**:
   - Guests join using only **Room Code + Display Name** (no account, no signup, no password).
   - Guest session token is bound strictly to `roomId` and stored exclusively in `sessionStorage` (`src/utils/guestSession.ts`).
   - Guests are isolated inside `GuestGroupExamShell` and blocked from Student Dashboard, Admin Control Center, AI proxy (`/api/ai/chat`), and other rooms.
   - On submission or room end, the guest session is marked consumed/locked against re-entry.
4. **Disconnect Resilience & Persistence**:
   - WebSocket disconnect marks a participant `disconnected` in lobby/runtime telemetry without cancelling or halting a running exam for other participants.
   - All rooms persist to `private-data/v1/groups/*.json` via `GroupRoomHub` and hydrate cleanly on server restart.
5. **Admin Visibility**:
   - New authenticated endpoint `GET /api/admin/groups` and UI tab **Examinations → Group Exam History** (`AdminGroupExamHistoryPanel.tsx`) allow Admins to inspect all live and completed group rooms, participant scores, guest flags, and timestamps.

## 3. Automated Test Coverage
- Unit & state-machine tests: `src/utils/groupTestEngine.test.ts`, `src/utils/guestSession.test.ts`
- End-to-end server hub & RBAC tests: `src/storage/repositoryStorage.test.ts` (covers room create, join, ready gate, start, submit, guest token isolation, and Admin Group Exam History endpoint).
