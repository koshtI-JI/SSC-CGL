# Backup & Restore Guide — Path to CGL v2.5.0

Because Path to CGL v2.5.0 stores structured JSON documents inside a **Private GitHub Repository (`private-data/v1/`)**, every write automatically creates an immutable Git commit history with point-in-time recovery.

---

## 1. Automated Version History (GitHub Private Repo Mode)

- Every `PUT /api/repo/doc` creates a tracked Git commit in the private data repository (`private-data/v1/...`).
- **Restoring a Single Student or Note File**:
  1. Locate the file in the private repository (e.g. `private-data/v1/users/damini_01/syllabus-progress.json` or `private-data/v1/catalog/topic-notes/ga_hist_indus_valley.json`).
  2. Inspect its Git commit history and revert or check out the desired prior commit SHA.
  3. On next load, the student's browser automatically hydrates the restored document.

---

## 2. Full Offline Snapshot Backup

To archive a complete point-in-time backup of all private learner data and notes:

```bash
# Clone or pull your private data repository to a secure local machine
git clone --mirror https://github.com/<owner>/<private-data-repo>.git private-data-backup.git
tar -czf path-to-cgl-data-backup-$(date +%Y%m%d).tar.gz private-data-backup.git
```

Store encrypted archives strictly outside the public web repository and outside `public/` / `dist/`.

---

## 3. Workspace Pre-Upgrade Baseline

A pre-v2.5.0 workspace backup archive was captured prior to all v2.5.0 modifications at:
- `/tmp/path-to-cgl-backups/pre-v2.5.0-baseline.tar.gz`

---

## 4. Local Dev Store Cleanup

When running in `local_gateway_fs` mode during local development or QA:
- Local test data is stored exclusively inside `.private-data-local/` (gitignored).
- Deleting `.private-data-local/` cleanly resets local dev fixtures without affecting any remote GitHub repository or production state.
