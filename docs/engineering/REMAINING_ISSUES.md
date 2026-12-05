# PATH TO CGL — Remaining Issues & Honest Limitations

Everything fixable inside the local codebase has been repaired and verified. The items below genuinely require external infrastructure, Firebase Console configuration, or explicit owner approval and are therefore documented honestly rather than hidden or faked.

---

## 1. Critical External Blocker: Live Firestore Rules Lack `request.auth` (P0-02)
- **Current State**: Live `firestore.rules` in production validates document structure and types, but does not yet enforce `request.auth != null` or `request.auth.token.role == 'admin'`.
- **Why Not Deployed Yet**: The client currently authenticates students and Admin via custom credentials stored in Firestore (`vipInvites` / `settings/adminCredentials`) without minting Firebase Auth JWTs. Deploying `DRAFT_firestore.rules` before enabling Firebase Authentication and wiring sign-in tokens would lock out all students and Admin.
- **Prepared Artifact**: `DRAFT_firestore.rules` (updated for student dynamic practice tests and verified with `npx eslint DRAFT_firestore.rules` = 0 errors) is ready for staged rollout once the owner completes Step 1 in `OWNER_ACTIONS.md`.

## 2. Live `settings/platformConfig` Document Blocked by Un-Updated Production Rules
- **Current State**: Until `DRAFT_firestore.rules` (or a rule allowing `settings/platformConfig`) is deployed to production Firestore, writes to `settings/platformConfig` remain persisted cleanly in local/IndexedDB storage without poisoning the sync queue (per existing guard in `savePlatformConfig`), and do not replicate cross-device via Firestore.
- **Resolution**: Resolved automatically once the owner deploys updated Firestore rules.

## 3. Client-Side AI API Key Exposure on Static Hosting
- **Current State**: Static GitHub Pages has no server-side backend runtime; any runtime AI key stored in browser `localStorage` or bundled via `VITE_GROQ_API_KEY` is accessible to anyone inspecting DevTools.
- **Resolution**: Route AI calls through a server-side proxy (e.g., Cloudflare Worker or Firebase Cloud Function) in a future backend milestone (`OWNER_ACTIONS.md`).

## 4. Legacy SHA-256 Hashes Until Rotated
- **Current State**: Existing Firestore `settings/adminCredentials` and `vipInvites` records keep their legacy SHA-256 hashes for zero-lockout backward compatibility.
- **Resolution**: After deploying this release, rotating the Admin Master Password and resetting VIP passwords once automatically upgrades all stored hashes to salted PBKDF2-SHA256 without changing any UID.

## 5. Git Repository Metadata Absent in Sandbox Container
- **Current State**: `.git` is not present inside this isolated container workspace. Per instructions, `git init` was NOT executed. Rollback baseline archive is stored at `/tmp/path-to-cgl-backups/pre-master-repair-baseline.tar.gz`.
