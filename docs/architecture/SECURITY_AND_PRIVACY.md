# Security & Privacy Architecture — Path to CGL v2.5.0

Path to CGL is built for a private cohort of 2–5 regular learners and invited group-test friends. Every layer enforces defense-in-depth so personal study data, credentials, and GitHub tokens are never exposed to the public web or client bundles.

---

## 1. Security Threat Boundaries

```mermaid
flowchart TD
  Public["Public Static Assets (public/, dist/)"] --> PrivacyGate["npm run privacy:check (0 PII, 0 private-data/, 0 PATs)"]
  Client["Browser SPA"] -->|"No PATs, No Admin Secrets, XSS-Safe Markdown"| Gateway["Express Gateway (server.ts)"]
  Gateway -->|"HMAC Bearer Verification + RBAC Path Lock"| RepoGuard["assertNoSecretsInPayload()"]
  RepoGuard -->|"Server-only GITHUB_STORAGE_TOKEN"| PrivateRepo["Private GitHub Repository (private-data/v1/)"]
```

---

## 2. Implemented Controls

| Control Area | Enforcement Mechanism | Verification |
| --- | --- | --- |
| **Zero Frontend Secrets** | No `GITHUB_STORAGE_TOKEN`, `ADMIN_GATEWAY_SECRET`, or Firebase private key in `src/`, `VITE_*`, LocalStorage, SessionStorage, or IndexedDB. | Verified via `privacy:check` and unit tests. |
| **Public Artifact Privacy Gate** | `scripts/check-public-privacy.mjs` scans `public/`, `dist/`, `dist-maintenance/`, and `dist-sw-cleanup-release/` for `private-data/`, PAT patterns, internal prompt files, and sensitive student/credential artifacts. | Automated build gate (71 files scanned, 0 violations). |
| **RBAC Path Isolation** | `server/githubGatewayStore.ts` + `server.ts` reject `..` traversal, non-`private-data/v1/` roots, cross-student writes, and non-admin catalog writes with `HTTP 403`. | Automated HTTP gateway integration tests. |
| **Payload Secret Guard** | `assertNoSecretsInPayload` blocks `ghp_`, `github_pat_`, private key headers, and legacy `currentPassword` fields before persistence. | Unit-tested in `repositoryStorage.test.ts`. |
| **XSS-Safe Notes & Links** | `src/utils/safeMarkdown.ts` parses Markdown into structured React nodes without `dangerouslySetInnerHTML`; `isSafeExternalPdfUrl` blocks `javascript:` and `data:` URIs. | Unit-tested in `safeMarkdown.test.ts`. |
| **Firebase Staged Hardening** | `DRAFT_firestore.rules` removes unauthenticated access and bans `currentPassword`; live remote Firestore rules are never mutated automatically without owner approval. | Documented in Security Audit & Owner Actions. |
| **Zero Permanent SW Cache Risk** | Complete removal of VitePWA/Workbox precaching prevents stale security policies from persisting offline on user browsers. | Verified in `dist/`, `dist-maintenance/`, and live Chromium (`getRegistrations().length === 0`). |
