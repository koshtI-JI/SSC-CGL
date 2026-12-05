# Troubleshooting Guide — Path to CGL v2.5.0

Quick diagnostics and fixes for common local development, gateway storage, and Group Mock Test issues.

---

## 1. Dev Server Fails to Start on Port 3000

- **Symptom**: `EADDRINUSE: address already in use :::3000` or Vite fails to boot.
- **Fix**:
  - Ensure `package.json` runs `"dev": "tsx server.ts"` (Express mounts Vite middleware and `/ws/groups` on port 3000).
  - Stop any orphaned Node process listening on port 3000 and restart `npm run dev`.
  - Verify `curl http://localhost:3000/api/health` returns `{"ok":true,"version":"2.5.0",...}`.

---

## 2. Storage Backend Shows `local_gateway_fs` Instead of `github_private_repo`

- **Cause**: One or more of `GITHUB_STORAGE_TOKEN`, `GITHUB_STORAGE_OWNER`, or `GITHUB_STORAGE_REPO` is unset in the server environment.
- **Fix**: Set all three variables in the server runtime environment (refer to `.env.example`) and restart `server.ts`. Never prefix them with `VITE_`.

---

## 3. `HTTP 401` or `HTTP 403` on `/api/repo/doc`

- **`401 Unauthorized`**: Session token expired or missing. Sign in again via the Auth Gateway (or `/om` for Admin).
- **`403 Forbidden`**:
  - A student attempted to write another student's UID path or an admin catalog path.
  - Or a request path attempted directory traversal (`..`) outside `private-data/v1/`.

---

## 4. `HTTP 400` Rejected by Payload Secret Guard

- **Cause**: A note, profile, or document write contained a pattern matching a GitHub PAT (`ghp_`, `github_pat_`), private key block, or banned `currentPassword` field.
- **Fix**: Remove any credential or token string from the payload before saving.

---

## 5. Topic Action Modal Shows `0 exact Qs`

- **Cause**: No non-rejected questions currently have an exact `microTopicId` matching that syllabus node (strict mode intentionally has `hasBroadFallback: false`).
- **Fix**:
  - Use **Generate Topic Questions (Draft)** inside the Topic Action Modal, or
  - Open Admin `/om` -> **Syllabus & Notes** to tag legacy ambiguous questions with the exact `microTopicId`.

---

## 6. Group Mock Test Friend Cannot Connect via WebSocket

- **Check**:
  - Confirm both devices are pointing to the same gateway origin hosting `/ws/groups`.
  - Confirm the room code (`XXXX-XXXX`) is active and not `finished` or `cancelled`.
  - Behind a reverse proxy (Nginx/Caddy/Cloud Run), ensure WebSocket `Upgrade` and `Connection: upgrade` headers are forwarded to port 3000.
