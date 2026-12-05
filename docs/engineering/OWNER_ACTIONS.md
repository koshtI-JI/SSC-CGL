# Owner Actions Runbook — Path to CGL v2.5.0

These are the exact manual actions reserved exclusively for the project owner before going live. None of these were executed automatically so live infrastructure remains 100% protected.

---

## 1. Provision Private GitHub Storage Repository

1. Create a **Private** GitHub repository (e.g. `ssc-cgl-private-data`) under your GitHub account.
2. Create a **Fine-Grained Personal Access Token** scoped **ONLY** to that single private repository with permission:
   - **Contents**: `Read and write`
   - All other permissions: `No access`
3. Set the following **server-only** environment variables on your Node.js hosting provider (never in `VITE_*` or frontend files):
   ```bash
   GITHUB_STORAGE_TOKEN=<your-fine-grained-pat>
   GITHUB_STORAGE_OWNER=<your-github-username>
   GITHUB_STORAGE_REPO=<your-private-data-repo>
   GITHUB_STORAGE_BRANCH=main
   GATEWAY_SESSION_SECRET=<32+ char random hex secret>
   ADMIN_GATEWAY_SECRET=<strong admin gateway password/secret>
   ```
4. Start the production server with `npm run build && NODE_ENV=production npm start` and verify `GET /api/health` reports:
   `"storageBackend": "github_private_repo"`.

---

## 2. GitHub Pages Legacy SW Cleanup (Optional, Owner-Approved Only)

- GitHub Pages (`https://koshti-ji.github.io/SSC-CGL/`) is currently **unpublished (`None`)**.
- When you are ready to purge legacy Service Workers from older student devices:
  1. Run `npm run deploy:sw-cleanup:dry-run` and inspect `dist-sw-cleanup-release/`.
  2. Publish that static cleanup bundle temporarily to GitHub Pages only when you explicitly decide to clear older cached devices.
  3. Re-unpublish GitHub Pages (`None`) or switch to the standalone maintenance page (`dist-maintenance/`) once older devices have checked in.

---

## 3. Legacy Firebase Security Cleanup (If Legacy Firebase Project Remains Active)

1. Export a full backup of existing Firestore collections before touching any data.
2. Remove legacy plaintext `currentPassword` fields from `vipInvites` after verifying all learners are mapped to authenticated accounts.
3. Review and deploy `DRAFT_firestore.rules` to enforce server-managed admin authorization and strict student document ownership.
