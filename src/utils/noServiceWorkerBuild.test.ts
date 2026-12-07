import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { shouldFallbackToLocalOnError } from './localFallbackStore';

const ROOT = process.cwd();

test('vite.config.ts, package.json, and src/main.tsx configure safe auto-updating VitePWA', () => {
  const viteConfig = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8');
  const pkgJson = fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8');
  const mainTsx = fs.readFileSync(path.join(ROOT, 'src', 'main.tsx'), 'utf8');

  assert.equal(/vite-plugin-pwa/.test(viteConfig), true, 'vite.config.ts should import vite-plugin-pwa');
  assert.equal(/VitePWA\s*\(/.test(viteConfig), true, 'vite.config.ts should register VitePWA plugin');
  assert.equal(/registerType:\s*['"]autoUpdate['"]/.test(viteConfig), true, 'VitePWA should use autoUpdate');
  assert.equal(/navigateFallback:\s*null/.test(viteConfig), true, 'VitePWA workbox should set navigateFallback: null for GitHub Pages subpath safety');
  assert.equal(/"vite-plugin-pwa"/.test(pkgJson), true, 'package.json should list vite-plugin-pwa');
  assert.equal(/virtual:pwa-register/.test(mainTsx), true, 'src/main.tsx should register SW via virtual:pwa-register');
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

test('PWA icon assets exist and private public/assets/aistudio directory does not exist', () => {
  assert.equal(
    fs.existsSync(path.join(ROOT, 'public', 'assets', 'aistudio')),
    false,
    'Private public/assets/aistudio directory must not exist'
  );
  assert.equal(
    fs.existsSync(path.join(ROOT, 'public', 'pwa-192x192.png')),
    true,
    'public/pwa-192x192.png must exist for PWA manifest'
  );
  assert.equal(
    fs.existsSync(path.join(ROOT, 'public', 'pwa-512x512.png')),
    true,
    'public/pwa-512x512.png must exist for PWA manifest'
  );
  assert.equal(
    fs.existsSync(path.join(ROOT, 'public', 'pwa-maskable-512x512.png')),
    true,
    'public/pwa-maskable-512x512.png must exist for maskable PWA icon'
  );
});
