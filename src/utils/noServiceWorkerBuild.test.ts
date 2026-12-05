import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { shouldFallbackToLocalOnError } from './localFallbackStore';

const ROOT = process.cwd();

function listSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listSourceFiles(full));
    } else if (/\.(ts|tsx|js|jsx|html)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) {
      results.push(full);
    }
  }
  return results;
}

test('vite.config.ts, package.json, and index.html contain zero VitePWA / Workbox / manifest registration', () => {
  const viteConfig = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8');
  const pkgJson = fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  assert.equal(/vite-plugin-pwa|VitePWA|injectManifest/i.test(viteConfig), false);
  assert.equal(/"vite-plugin-pwa"/.test(pkgJson), false);
  assert.equal(/manifest\.webmanifest|rel=["']manifest["']|serviceWorker\.register/i.test(indexHtml), false);
  assert.equal(fs.existsSync(path.join(ROOT, 'src', 'sw.ts')), false);
});

test('src/ contains zero permanent Service Worker registration or Workbox runtime imports', () => {
  const files = listSourceFiles(path.join(ROOT, 'src'));
  const forbiddenPatterns: Array<[string, RegExp]> = [
    ['navigator.serviceWorker.register', /navigator\.serviceWorker\.register\s*\(/],
    ['virtual:pwa-register', /virtual:pwa-register/],
    ['workbox-window', /workbox-window/],
    ['workbox-precaching', /workbox-precaching/],
    ['precacheAndRoute', /precacheAndRoute/],
    ['caches.open / caches.put', /caches\.(open|put|match)\s*\(/],
  ];

  const violations: string[] = [];
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    for (const [label, regex] of forbiddenPatterns) {
      if (regex.test(content)) {
        violations.push(`${path.relative(ROOT, file)} matched forbidden pattern: ${label}`);
      }
    }
  }

  assert.deepEqual(violations, []);
});

test('Question/data fallback triggers on genuine network/offline errors and NEVER on auth/permission errors', () => {
  // Genuine network / offline / quota failures SHOULD allow fallback
  assert.equal(
    shouldFallbackToLocalOnError({ code: 'unavailable', message: 'client is offline' }),
    true
  );
  assert.equal(
    shouldFallbackToLocalOnError(new Error('Failed to get document because the client is offline')),
    true
  );
  assert.equal(
    shouldFallbackToLocalOnError({ code: 'resource-exhausted', message: 'Quota exceeded' }),
    true
  );

  // Auth & authorization failures MUST NEVER trigger local fallback
  assert.equal(
    shouldFallbackToLocalOnError({
      code: 'permission-denied',
      message: 'Missing or insufficient permissions.',
    }),
    false
  );
  assert.equal(
    shouldFallbackToLocalOnError({
      code: 'unauthenticated',
      message: 'Request had invalid authentication credentials.',
    }),
    false
  );
  assert.equal(
    shouldFallbackToLocalOnError({
      code: 'permission-denied',
      message: 'permission-denied: service unavailable for unauthorized user',
    }),
    false
  );
  assert.equal(
    shouldFallbackToLocalOnError({
      code: 'auth/invalid-credential',
      message: 'Invalid auth credential',
    }),
    false
  );
  assert.equal(
    shouldFallbackToLocalOnError({
      code: 'failed-precondition',
      message: 'The query requires an index',
    }),
    false
  );
  assert.equal(
    shouldFallbackToLocalOnError({
      code: 'aborted',
      message: 'Transaction aborted',
    }),
    false
  );
});

test('repository contains zero unexpected permanent SW, Workbox, manifest, dev-dist, or public/assets/aistudio artifacts', () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'dev-dist')), false, 'Obsolete dev-dist/ directory must not exist');
  assert.equal(
    fs.existsSync(path.join(ROOT, 'public', 'assets', 'aistudio')),
    false,
    'Private public/assets/aistudio directory must not exist'
  );

  const SKIP_DIRS = new Set(['node_modules', '.git', '.aistudio', '.playwright-cli', 'docs', 'reports']);
  const ALLOWED_CLEANUP_WORKERS = new Set([
    'dist-sw-cleanup/sw.js',
    'dist-sw-cleanup-release/sw.js',
  ]);
  const FORBIDDEN_FILE_REGEX = /^(sw\.(js|mjs|ts)|registerSW\.js|workbox-[^/]+\.js|manifest\.webmanifest)$/i;

  const unexpected: string[] = [];
  function walk(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(ROOT, full).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        walk(full);
      } else if (entry.isFile()) {
        if (FORBIDDEN_FILE_REGEX.test(entry.name) && !ALLOWED_CLEANUP_WORKERS.has(rel)) {
          unexpected.push(rel);
        }
      }
    }
  }

  walk(ROOT);
  assert.deepEqual(unexpected, []);
});

