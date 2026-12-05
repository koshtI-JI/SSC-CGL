# Authentication & Authorization Architecture — Path to CGL v2.5.0

Path to CGL v2.5.0 enforces **server-verified role-based access control (RBAC)** while preserving existing stable student identities (`damini_01`, `demo_123`) and supporting frictionless invited-friend participation in Group Mock Tests.

---

## 1. Identity Roles & Stable UIDs

| Role | Example UID | Authentication Mechanism | Permitted Scope |
| --- | --- | --- | --- |
| **`student`** | `damini_01`, `demo_123`, custom learner UIDs | `/api/auth/session` (student identity verification -> HMAC-SHA256 signed bearer token) | Read shared catalog/notes/questions; read/write **only** `private-data/v1/users/<own-uid>/*`; create/join Group Mock rooms. |
| **`admin`** | `admin_owner` | `/api/auth/admin` (server-side verification against `ADMIN_GATEWAY_SECRET` -> signed admin token) | Full read/write across `private-data/v1/catalog/*`, `questions/*`, `admin/*`, and read access to cohort summaries. |
| **`guest_friend`** | `guest_<random>` | Invited via Group Room Code + Link (`/api/groups/:code/join`) | Scoped exclusively to the joined Group Mock Test room (`questions`, countdown, own submission, room leaderboard). Zero access to private student records or admin endpoints. |

---

## 2. Authorization Flow

```mermaid
flowchart TD
  Req["Incoming HTTP / WS Request"] --> HasToken{"Valid Signed Bearer Token?"}
  HasToken -->|No| Reject401["HTTP 401 Unauthorized"]
  HasToken -->|Yes| ParsePath["Validate Canonical Path (private-data/v1/...)"]
  ParsePath -->|Traversal / Unknown Root| Reject403["HTTP 403 Forbidden"]
  ParsePath -->|Valid Path| CheckRole{"Role & Ownership Rule"}
  CheckRole -->|Student writing other UID| Reject403
  CheckRole -->|Student writing catalog/admin| Reject403
  CheckRole -->|Guest accessing /api/repo/*| Reject403
  CheckRole -->|Authorized| ScanPayload{"Write? Scan for Secrets"}
  ScanPayload -->|Secret / PAT / Password Detected| Reject400["HTTP 400 Rejected by Secret Guard"]
  ScanPayload -->|Clean / Read| Allow["Execute Store Operation"]
```

---

## 3. Token & Session Hygiene

- **Signing**: Gateway tokens are signed server-side using HMAC-SHA256 (`GATEWAY_SESSION_SECRET`, with an ephemeral random secret generated at boot only in local dev if unset).
- **No Client-Side Privilege Escalation**: Changing a local React state flag or localStorage role cannot grant admin write access; every `PUT /api/repo/doc` and admin route re-verifies the cryptographic signature and role claim on the server.
- **No Legacy Password Fields**: Legacy plaintext `currentPassword` fields are rejected by both Firestore draft rules (`DRAFT_firestore.rules`) and the repository gateway secret scanner.
- **Stable UID Preservation**: Mutable display names or login aliases never overwrite canonical UIDs (`damini_01`, `demo_123`).
