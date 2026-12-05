# Repository Storage Architecture — Path to CGL v2.5.0

Path to CGL v2.5.0 introduces a **Private GitHub Repository Storage** layer (`private-data/v1/`) mediated exclusively by the backend gateway (`server/githubGatewayStore.ts`).

---

## 1. Canonical Directory Layout (`private-data/v1/`)

```text
private-data/
  v1/
    meta/
      manifest.json                    # Schema version, catalog metadata
    catalog/
      syllabus-catalog.json            # Admin-managed 3-level taxonomy overrides
      topic-notes/
        <microTopicId>.json            # Curated EN/HI Markdown notes & validated PDF URLs
    questions/
      question-bank.json               # Verified & draft 3-ID-tagged question pool
    users/
      <uid>/
        profile.json                   # Non-secret learner preferences & stable UID
        syllabus-progress.json         # Per-topic read, bookmark, attempts, bestScorePct
        attempts.json                  # Historical mock/topic test outcomes
        mistakes.json                  # Mistake Notebook entries
    groups/
      rooms/
        <roomCode>.json                # Group room config, frozen question set, final leaderboard
    admin/
      audit-log.json                   # Admin syllabus/note/migration actions
```

---

## 2. Storage Backend Modes

`GitHubGatewayStore` automatically selects the active backend based on server environment configuration:

| Mode | Trigger | Behavior |
| --- | --- | --- |
| **`github_private_repo`** | `GITHUB_STORAGE_TOKEN`, `GITHUB_STORAGE_OWNER`, and `GITHUB_STORAGE_REPO` are set on the server | Reads/writes Base64 JSON blobs via the GitHub Contents API (`GET/PUT /repos/{owner}/{repo}/contents/{path}`) using `sha` for optimistic concurrency and automatic conflict retries. |
| **`local_gateway_fs`** | GitHub env vars are unset (local development & automated CI/test runs) | Persists identical JSON envelopes + deterministic content SHAs inside `.private-data-local/` (gitignored, never bundled in `public/` or `dist/`). |

---

## 3. Read/Write Sequence & Optimistic Concurrency

```mermaid
sequenceDiagram
  participant Client as Browser (RepositoryDataAdapter)
  participant GW as Express Gateway (/api/repo/doc)
  participant Guard as RBAC + Secret Scanner
  participant Store as GitHubGatewayStore (GH API / Local FS)

  Client->>GW: GET /api/repo/doc?path=private-data/v1/users/damini_01/syllabus-progress.json
  GW->>Guard: Verify HMAC Bearer Token + Path Ownership
  Guard-->>GW: Allowed (uid === damini_01)
  GW->>Store: getDocument(path)
  alt Document exists
    Store-->>GW: { exists: true, data, sha, updatedAtMs }
  else Uninitialized allowlisted path
    Store-->>GW: { exists: false, data: null, sha: null }
  end
  GW-->>Client: HTTP 200 JSON (zero noisy 404 console errors)

  Client->>GW: PUT /api/repo/doc { path, data, expectedSha }
  GW->>Guard: Verify Role + Scan Payload for Secrets/PATs
  Guard-->>GW: Clean & Authorized
  GW->>Store: putDocument(path, data, expectedSha)
  alt SHA conflict (409)
    Store-->>GW: 409 Conflict + latest document
    GW-->>Client: 409 -> Client runs monotonic merge & retries
  else Success
    Store-->>GW: { ok: true, sha: newSha }
    GW-->>Client: HTTP 200 { ok: true, sha }
  end
```

---

## 4. Safety Guarantees

- **Strict Path Allowlist**: Any path containing `..`, null bytes, leading slashes, or outside `private-data/v1/` is rejected with `HTTP 403`.
- **Payload Secret Scanner (`assertNoSecretsInPayload`)**: Blocks commits containing GitHub tokens (`ghp_`, `github_pat_`), Firebase private keys, raw password fields (`currentPassword`), or bearer secrets before they ever touch disk or GitHub.
- **Public Bundle Isolation**: `scripts/check-public-privacy.mjs` fails the build if `private-data/` or any credential/PII artifact ever appears in `public/`, `dist/`, `dist-maintenance/`, or `dist-sw-cleanup-release/`.
