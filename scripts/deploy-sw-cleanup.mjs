import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Safe Isolated Release Assembler for Temporary Legacy Service Worker Cleanup Window.
 *
 * WHY THIS EXISTS:
 * Standard `npm run deploy` triggers `predeploy` (`BASE_PATH=/SSC-CGL/ npm run build`),
 * which rebuilds `dist/` cleanly and wipes any manually copied `sw.js`.
 *
 * This script solves that trap permanently:
 * 1. Builds the pure network-direct app (`dist/` or `dist-maintenance/`) with zero permanent SW files.
 * 2. Builds the opt-in temporary migration worker (`dist-sw-cleanup/sw.js`).
 * 3. Assembles an isolated release bundle in `dist-sw-cleanup-release/` containing the built app
 *    plus `sw.js` at `/SSC-CGL/sw.js` while leaving `dist/` and `dist-maintenance/` 100% SW-free.
 * 4. Runs the automated privacy scanner against `dist-sw-cleanup-release/`.
 * 5. Defaults to `--dry-run` (NEVER publishes to gh-pages unless `--publish` is explicitly passed).
 */

const ROOT = process.cwd();
const args = new Set(process.argv.slice(2));
const modeArg = process.argv.slice(2).find((a) => a.startsWith('--mode='));
const mode = modeArg ? modeArg.split('=')[1] : 'standard';

if (mode !== 'standard' && mode !== 'maintenance') {
  console.error(`[deploy-sw-cleanup] Invalid --mode=${mode}. Allowed: standard, maintenance.`);
  process.exit(1);
}

const shouldPublish = args.has('--publish');
const isDryRun = !shouldPublish || args.has('--dry-run');

function run(cmd, extraEnv = {}) {
  console.log(`[deploy-sw-cleanup] $ ${cmd}`);
  execSync(cmd, {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
}

function listFilesRecursive(dir, baseDir = dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listFilesRecursive(full, baseDir));
    } else if (entry.isFile()) {
      out.push(path.relative(baseDir, full).replace(/\\/g, '/'));
    }
  }
  return out.sort();
}

const sourceDirName = mode === 'maintenance' ? 'dist-maintenance' : 'dist';
const sourceDir = path.join(ROOT, sourceDirName);
const cleanupWorkerPath = path.join(ROOT, 'dist-sw-cleanup', 'sw.js');
const releaseDir = path.join(ROOT, 'dist-sw-cleanup-release');

// Step 1: Build network-direct app (includes pre/post privacy check)
if (mode === 'maintenance') {
  run('npm run build:maintenance');
} else {
  run('npm run build', { BASE_PATH: '/SSC-CGL/' });
}

// Verify standard/maintenance output directory itself contains ZERO SW / manifest artifacts
const sourceFiles = listFilesRecursive(sourceDir);
const forbiddenInSource = sourceFiles.filter((f) =>
  /(^|\/)(sw\.(js|mjs)|registerSW\.js|workbox-[^/]+\.js|manifest\.webmanifest)$/i.test(f)
);
if (forbiddenInSource.length > 0) {
  console.error(
    `[deploy-sw-cleanup] ABORT: ${sourceDirName}/ unexpectedly contains SW/PWA files: ${forbiddenInSource.join(', ')}`
  );
  process.exit(1);
}

// Step 2: Build temporary one-time migration cleanup worker
run('npm run build:sw-cleanup');
if (!fs.existsSync(cleanupWorkerPath)) {
  console.error('[deploy-sw-cleanup] ABORT: dist-sw-cleanup/sw.js was not generated.');
  process.exit(1);
}

// Step 3: Assemble isolated release directory without mutating dist/ or dist-maintenance/
fs.rmSync(releaseDir, { recursive: true, force: true });
fs.cpSync(sourceDir, releaseDir, { recursive: true });
fs.copyFileSync(cleanupWorkerPath, path.join(releaseDir, 'sw.js'));

// Step 4: Privacy-scan the assembled isolated release bundle
run('node scripts/check-public-privacy.mjs dist-sw-cleanup-release');

const releaseFiles = listFilesRecursive(releaseDir);
console.log(
  `[deploy-sw-cleanup] Assembled isolated release (${mode}) in dist-sw-cleanup-release/ (${releaseFiles.length} files, including /SSC-CGL/sw.js).`
);
console.log(
  `[deploy-sw-cleanup] Verified ${sourceDirName}/ remains 100% Service-Worker-free (${sourceFiles.length} files).`
);

if (isDryRun) {
  console.log('[deploy-sw-cleanup] DRY-RUN COMPLETE — GitHub Pages was NOT modified or published.');
  console.log('[deploy-sw-cleanup] Inspect dist-sw-cleanup-release/ and run with --publish only when explicitly approved by owner.');
  process.exit(0);
}

// Step 5: Publish isolated directory directly (bypasses npm run deploy / predeploy so sw.js is preserved)
console.log('[deploy-sw-cleanup] Publishing dist-sw-cleanup-release/ directly via gh-pages (bypassing predeploy)...');
run('npx gh-pages -d dist-sw-cleanup-release');
console.log('[deploy-sw-cleanup] Publish complete. Remember to remove sw.js and switch to standard network-direct deploy after cleanup window.');
