import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

/**
 * Automatic test discovery runner for Path to CGL v2.5.0.
 * Recursively discovers EVERY `*.test.ts` file under `src/` and `server/`
 * so no test suite can ever be silently omitted from `npm test`.
 */

const ROOT = process.cwd();
const SEARCH_DIRS = ['src', 'server'];

function discoverTestFiles(dirAbs, out = []) {
  if (!fs.existsSync(dirAbs)) return out;
  for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) {
      continue;
    }
    const full = path.join(dirAbs, entry.name);
    if (entry.isDirectory()) {
      discoverTestFiles(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.test.ts')) {
      out.push(path.relative(ROOT, full).replace(/\\/g, '/'));
    }
  }
  return out;
}

const files = SEARCH_DIRS.flatMap((d) => discoverTestFiles(path.join(ROOT, d))).sort();

if (files.length === 0) {
  console.error('[test] No *.test.ts files discovered under src/ or server/.');
  process.exit(1);
}

console.log(`[test] Discovered ${files.length} test file(s):`);
for (const f of files) {
  console.log(`  - ${f}`);
}

const tsxCli = path.join(ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs');

const result = spawnSync(process.execPath, [tsxCli, '--test', ...files], {
  cwd: ROOT,
  stdio: 'inherit',
  env: process.env,
});

if (result.error) {
  console.error('[test] Failed to launch test runner:', result.error);
}

process.exit(result.status ?? 1);
