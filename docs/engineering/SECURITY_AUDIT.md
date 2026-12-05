# Security Audit Report — Path to CGL v2.5.0

Audit scope covers client bundle hygiene, backend gateway authorization, secret handling, XSS defenses, Service Worker removal, and staged Firebase hardening.

---

## 1. Verified Security Posture

| Audit Check | Status | Verification Evidence |
| --- | --- | --- |
| **No GitHub PATs in Frontend / `VITE_*` / Browser Storage** | **PASS** | All GitHub API calls occur exclusively inside `server/githubGatewayStore.ts` using server-only `process.env.GITHUB_STORAGE_TOKEN`. |
| **RBAC & Path Traversal Protection** | **PASS** | `server.ts` enforces HMAC-SHA256 bearer verification, blocks `..` / out-of-root paths with `403`, isolates students to `private-data/v1/users/<own-uid>/*`, and restricts catalog/admin writes to `admin` tokens. |
| **Payload Secret Guard** | **PASS** | `assertNoSecretsInPayload()` rejects `ghp_`, `github_pat_`, PEM private keys, and legacy `currentPassword` fields before persistence. |
| **Zero PII / `private-data/` in Public & Build Outputs** | **PASS** | `npm run privacy:check` scans `public/`, `dist/`, `dist-maintenance/`, and `dist-sw-cleanup-release/` (`71` files, `0` violations). |
| **XSS Prevention in Curated Notes & PDF Links** | **PASS** | `src/utils/safeMarkdown.ts` renders structured React nodes without `dangerouslySetInnerHTML`; `isSafeExternalPdfUrl()` restricts external links to `http:` / `https:`. |
| **Zero Permanent Service Workers** | **PASS** | VitePWA/Workbox removed; `dist/` and `dist-maintenance/` contain `0` SW files; live browser `getRegistrations().length === 0`. |
| **Production Isolation Preserved** | **PASS** | GitHub Pages remains unpublished (`None`); no remote GitHub branches or live Firestore security rules were altered. |

---

## 2. Known Pre-Deployment Requirements (Owner Action Needed)

1. **Production Environment Secrets**: Before deploying `server.ts` to production, configure strong non-default values for `GATEWAY_SESSION_SECRET`, `ADMIN_GATEWAY_SECRET`, and a fine-grained least-privilege `GITHUB_STORAGE_TOKEN` scoped exclusively to the single private data repository (`Contents: Read and Write`).
2. **Legacy Firebase Migration (Optional if retiring Firestore)**: If the legacy Firebase project remains active alongside v2.5.0, deploy the hardened `DRAFT_firestore.rules` only after completing the backup-first legacy `currentPassword` purge plan documented in `OWNER_ACTIONS.md`.
