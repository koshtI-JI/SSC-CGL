# PATH TO CGL v2.4.0 — Public Asset Privacy Audit

- **Audit Date**: 2026-11-19
- **Status**: **RESOLVED & PROTECTED WITH AUTOMATED PRE/POST-BUILD GATE**
- **Owner Backup Archive**: `/tmp/path-to-cgl-owner-private-backup/` (verified with `SHA256SUMS.txt` prior to any deletion)

---

## 1. Critical Privacy Exposures Identified & Remediated

### 1.1 Internal AI Studio Prompts & Repair Plans Removed from `public/assets/aistudio/`
Vite copies every file inside `public/` directly into `dist/` and `dist-maintenance/`. Previously, 5 internal documents were stored under `public/assets/aistudio/` and would have been publicly served over HTTP if published:

| Removed File (Backed Up First) | SHA-256 Checksum (in Owner Backup) | Risk |
|---|---|---|
| `public/assets/aistudio/Paste_November_19__2026_-_9_16PM_1c199d24` | `1c199d24a1da9eab7cad538ce55677029af67d4b89c911ac806e9c613e445f28` | Internal diagnostic/repair transcript |
| `public/assets/aistudio/PathToCGL_Master_Repair_Plan_b41b4299.txt` | `b41b42999ad2751982cd93bb4410edbfe9275ff0a8f52fcd94384ca7a274e7de` | Internal architecture & security plan |
| `public/assets/aistudio/Path_to_CGL_All_In_One_Implementation_Prompt-1_409a63a9.txt` | `409a63a932a087ec4a0fed958191c3e177d6d24188a90ce57acd479d226ef595` | Internal implementation prompt |
| `public/assets/aistudio/Path_to_CGL_All_In_One_Implementation_Prompt_409a63a9.md` | `409a63a932a087ec4a0fed958191c3e177d6d24188a90ce57acd479d226ef595` | Internal implementation prompt |
| `public/assets/aistudio/Path_to_CGL_All_In_One_Implementation_Prompt_409a63a9.txt` | `409a63a932a087ec4a0fed958191c3e177d6d24188a90ce57acd479d226ef595` | Internal implementation prompt |

**Action Taken**: All 5 files were archived with SHA-256 checksums to `/tmp/path-to-cgl-owner-private-backup/public_assets_aistudio/` and deleted from `public/assets/aistudio/` (empty `public/assets/` also removed).

### 1.2 Real Student Identifiers & XP Figures Scrubbed from Client-Bundled Source Code
Static grep across `src/` caught real cohort student identifiers compiled directly into client JavaScript bundles:
- `src/components/AdminUserManagementTab.tsx` (lines 370, 811): Replaced real student login ID examples (`damini_888`, `demo@123`) with anonymized placeholders (`aspirant_01`, `cgl_slot2`).
- `src/utils/projectBrain.ts` (lines 141, 143): Replaced personal student UIDs, login IDs, and historical XP counts (`502 XP/6 tests`, `530 XP/7 tests`) with policy-level architecture documentation.
- `src/lib/aiClient.ts` (lines 36–54): Replaced 20-character repeated-`x` API key placeholders (`gsk_xxxx...`, `sk-or-v1-xxxx...`) with short non-secret placeholders (`gsk_... (Groq API key)`).

### 1.3 Private Student Reports & Local Automation Artifacts Excluded via `.gitignore`
- `reports/` (`reports/cohort_summary.{json,md}`, `reports/backups/*_latest.json`, `reports/students/*.{json,md}` — 14 files): Backed up with SHA-256 manifest to `/tmp/path-to-cgl-owner-private-backup/reports/` and excluded in `.gitignore` (`reports/`) so private student backups and cohort summaries are never committed or published.
- `.aistudio/` and `.playwright-cli/` (local Playwright screenshots and console logs): Audited and excluded in `.gitignore`.

---

## 2. Automated Pre-Build & Post-Build Privacy Gate

- **Pure Scanner**: `src/utils/privacyScanner.ts`
- **Unit Tests**: `src/utils/privacyScanner.test.ts` (4 test suites covering forbidden paths, leaked prompts/plans, student PII/backups, password hashes, plaintext `currentPassword`, GitHub tokens, OpenAI/Groq/OpenRouter/Anthropic keys, Firebase service-account private keys, and allowlisting of the public browser Firebase Web App `apiKey`)
- **CLI Gate**: `scripts/check-public-privacy.mjs` (`npm run privacy:check`)
- **Build Integration**: Automatically executed BEFORE and AFTER every build in:
  - `npm run build` (`check public -> vite build -> check dist`)
  - `npm run build:maintenance` (`check public -> vite build --outDir dist-maintenance -> check dist-maintenance`)
  - `scripts/deploy-sw-cleanup.mjs` (scans `dist-sw-cleanup-release/`)
  - `.github/workflows/dev-task-verify.yml` and `.github/workflows/health-check.yml`

### Verified Clean `public/` Inventory (7 Files Only)
- `public/404.html`
- `public/app-control.json`
- `public/apple-touch-icon.png`
- `public/icon.svg`
- `public/pwa-192x192.png`
- `public/pwa-512x512.png`
- `public/pwa-maskable-512x512.png`

### Verification Output
- `npm run privacy:check`: **PASSED — 0 privacy/secret violations across `public/`, `dist/`, `dist-maintenance/`, and `dist-sw-cleanup-release/`.**
