# Walkthrough & Security Verification — Path to CGL Renovation

# Security Summary

- **SEC-01 (High — Fixed)**: Hardened `POST /api/auth/session` in `server.ts` and `server/githubGatewayStore.ts` with constant-time secret comparison (`crypto.timingSafeEqual` over SHA-256 digests), per-IP+account exponential brute-force lockout (`429` after 5 failures), strict identity payload validation, and fail-closed production enforcement (`403` whenever `NODE_ENV=production` and `ADMIN_GATEWAY_SECRET` is unset).
- **SEC-02 (High — Needs Follow-Up / Owner Approval)**: `firestore.rules` still lacks Firebase Auth `request.auth` enforcement on `/settings/adminCredentials` and `/vipInvites/{inviteKey}`. Per Part 18 owner-approval policy, rules were **not** deployed; a safe rollout checklist is documented in `docs/renovation/OWNER_ACTIONS.md`.
- **SEC-03 (Medium — Fixed)**: Added server-side AI proxy (`POST /api/ai/chat`, `GET /api/ai/status`) reading server-only `GROQ_API_KEY` / `AI_API_KEY` from `process.env`, enforcing authenticated non-guest sessions (`401`/`403`), and updated `.env.example` to remove `VITE_*` secret recommendations.
- **SEC-04 (Medium — Fixed)**: Added HTTP security response headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=(), geolocation=()`).
- **SEC-05 (Medium — Fixed)**: Removed leaked prompt attachment from `public/assets/aistudio/`; `node scripts/check-public-privacy.mjs public` passes with 0 violations.
- **SEC-06 (Low — Fixed)**: Enforced explicit `proctor.disableCamera()` cleanup when exiting `TcsIonTestEngine` (in addition to logout and session expiry).

## PoC Verification

- **SEC-01 & RBAC Verification (Automated Integration Test in `src/storage/repositoryStorage.test.ts`)**:
  - Attempted unverified `POST /api/auth/session` with `{ role: 'admin' }` against strict gateway → blocked with HTTP `403`.
  - Attempted 5 consecutive invalid admin secrets followed by valid secret → 6th attempt blocked with HTTP `429` (exponential lockout active).
  - Attempted `POST /api/auth/session` with `{ role: 'admin' }` when `enforceProductionAuth: true` and `ADMIN_GATEWAY_SECRET=''` → fail-closed HTTP `403`.
  - Attempted student token calling `GET /api/admin/groups` → blocked with HTTP `403`.
  - Attempted sandboxed guest token calling `POST /api/ai/chat` → blocked with HTTP `403`.
- **Public Privacy Scanner Verification**:
  - Executed `node scripts/check-public-privacy.mjs public` → `PASSED — scanned 7 file(s) across [public] with 0 privacy/secret violations.`
