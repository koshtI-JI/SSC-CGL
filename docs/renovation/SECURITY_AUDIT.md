# Security Audit — Path to CGL Renovation

**Scope**: Server Express Gateway (`server.ts`, `server/githubGatewayStore.ts`, `server/groupRoomHub.ts`), Client Auth & AI (`src/lib/aiClient.ts`, `src/utils/passwordHash.ts`, `src/components/AuthGateway.tsx`), Firestore Security Rules (`firestore.rules`), Public Privacy (`public/`, `scripts/check-public-privacy.mjs`).
**Audit Date**: 2026-11-21

---

## 1. Findings & Remediation Summary

| ID | Severity | Component | Finding | Status |
|---|---|---|---|---|
| SEC-01 | **High** | `server.ts` `/api/auth/session` | Previously issued signed `admin` tokens whenever `ADMIN_GATEWAY_SECRET` was unset, and lacked timing-safe comparison & repeated-failure exponential lockout. | **Fixed** (timing-safe secret check, exponential lockout after 5 failures, fail-closed in `NODE_ENV=production` when `ADMIN_GATEWAY_SECRET` is missing). |
| SEC-02 | **High** | `firestore.rules` | Current rules validate document schemas without `request.auth` checks; `/settings/adminCredentials` and `/vipInvites/{inviteKey}` remain accessible without server-issued Firebase Auth claims. | **Needs Owner Approval** (Part 18 strictly forbids deploying `firestore.rules` without explicit owner approval; hardened draft & rollout checklist documented in `OWNER_ACTIONS.md`). |
| SEC-03 | **Medium** | `src/lib/aiClient.ts` & `.env.example` | Previously encouraged `VITE_GROQ_API_KEY` / client-side `localStorage` keys. | **Fixed** (added authenticated server-side `/api/ai/chat` & `/api/ai/status` proxy reading server-only `GROQ_API_KEY` / `AI_API_KEY`, blocked guest access, updated `.env.example`, routed `aiClient.ts` through `/api/ai/chat` first). |
| SEC-04 | **Medium** | `server.ts` HTTP headers | Missing baseline security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`). | **Fixed** (`nosniff`, `strict-origin-when-cross-origin`, `camera=(self), microphone=(), geolocation=()`). Note: `X-Frame-Options` intentionally omitted to preserve iframe preview compatibility. |
| SEC-05 | **Medium** | `public/assets/aistudio/` | Uploaded prompt text file existed under `public/`, triggering privacy scanner & build test failure. | **Fixed** (deleted `/public/assets/aistudio/` and empty `/public/assets/`; `node scripts/check-public-privacy.mjs public` passes with 0 violations). |
| SEC-06 | **Low** | Camera lifecycle (`src/App.tsx`) | Camera proctoring tracks stopped on logout/offline expiry, but needed explicit stop guarantee on exam exit/completion. | **Fixed** (`proctor.disableCamera()` invoked on `TcsIonTestEngine` `onExit` in addition to logout and session expiry). |
| SEC-07 | **Info** | Password Hashing (`src/utils/passwordHash.ts`) | Uses PBKDF2-SHA256 (`120,000` iterations, 16-byte random salt, `pbkdf2_v1`) with legacy SHA-256 fallback & transparent upgrade. Never stores or logs plaintext passwords. | **Verified Safe** |

---

## 2. Role & Route Boundary Verification
- **Student Login UI (`/`)**: Strictly Student Login ID + Password, plus One-Time Guest Group Exam Join (`Room Code` + `Display Name`). Zero Google sign-in, zero Firebase email login UI, zero public signup.
- **Super Admin Route (`/om`)**: Isolated behind dedicated `/om` route; Admin endpoints (`/api/admin/groups`, `/api/groups/cleanup`, `/api/repo/migration/*`) enforce `actor.role === 'admin'` (`403` for students & guests, `401` for unauthenticated).
- **Sandboxed Guest Access**: Room-scoped HMAC token (`scopedRoomId`), stored exclusively in `sessionStorage`, blocked from `/api/repo/doc`, `/api/groups` creation, `/api/admin/groups`, `/api/ai/chat`, and other rooms' WebSocket/HTTP routes.

---

## 3. Secrets & Public Privacy Hygiene
- Private credentials (`GITHUB_STORAGE_TOKEN`, `GATEWAY_SESSION_SECRET`, `ADMIN_GATEWAY_SECRET`, `GROQ_API_KEY`, `AI_API_KEY`) are server-only environment variables in `.env.example`.
- Zero student UIDs, names, credentials, or prompt notes exist in `public/` or build outputs (enforced by `scripts/check-public-privacy.mjs` and `noServiceWorkerBuild.test.ts`).
