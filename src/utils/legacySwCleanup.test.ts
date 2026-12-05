import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isOwnedServiceWorkerScope,
  resolveAppScopeUrl,
  runLegacyServiceWorkerCleanup,
} from './legacySwCleanup';

test('resolveAppScopeUrl normalizes origin and baseUrl cleanly', () => {
  assert.equal(
    resolveAppScopeUrl('https://koshti-ji.github.io', '/SSC-CGL/'),
    'https://koshti-ji.github.io/SSC-CGL/'
  );
  assert.equal(
    resolveAppScopeUrl('https://koshti-ji.github.io/', 'SSC-CGL'),
    'https://koshti-ji.github.io/SSC-CGL/'
  );
  assert.equal(
    resolveAppScopeUrl('http://localhost:3000', '/'),
    'http://localhost:3000/'
  );
});

test('isOwnedServiceWorkerScope matches ONLY exact app scope and never unrelated origin apps', () => {
  const appScope = 'https://koshti-ji.github.io/SSC-CGL/';

  assert.equal(isOwnedServiceWorkerScope('https://koshti-ji.github.io/SSC-CGL/', appScope), true);
  assert.equal(isOwnedServiceWorkerScope('https://koshti-ji.github.io/SSC-CGL/sub/', appScope), true);

  // Must NEVER match unrelated apps on the same GitHub Pages origin
  assert.equal(isOwnedServiceWorkerScope('https://koshti-ji.github.io/OTHER-APP/', appScope), false);
  assert.equal(isOwnedServiceWorkerScope('https://koshti-ji.github.io/SSC-CGL-2/', appScope), false);
  assert.equal(isOwnedServiceWorkerScope('https://koshti-ji.github.io/', appScope), false);
  assert.equal(isOwnedServiceWorkerScope('https://other-domain.example/SSC-CGL/', appScope), false);
});

test('runLegacyServiceWorkerCleanup unregisters ONLY owned SWs and deletes ONLY owned caches', async () => {
  const appScope = 'https://koshti-ji.github.io/SSC-CGL/';
  const unregistered: string[] = [];

  const mockSwContainer = {
    async getRegistrations() {
      return [
        {
          scope: 'https://koshti-ji.github.io/SSC-CGL/',
          async unregister() {
            unregistered.push(this.scope);
            return true;
          },
        },
        {
          scope: 'https://koshti-ji.github.io/PORTFOLIO/',
          async unregister() {
            unregistered.push(this.scope);
            return true;
          },
        },
      ];
    },
  };

  const cacheMap = new Set<string>([
    'path-to-cgl-precache-app-path-to-cgl-v2',
    'path-to-cgl-precache-runtime-path-to-cgl-v2',
    'path-to-cgl-app-v1',
    'workbox-precache-v2-https://koshti-ji.github.io/SSC-CGL/',
    'workbox-precache-v2-https://koshti-ji.github.io/PORTFOLIO/',
    'other-app-v3-cache',
    'google-fonts-cache',
  ]);

  const mockCaches = {
    async keys() {
      return Array.from(cacheMap);
    },
    async delete(name: string) {
      return cacheMap.delete(name);
    },
  };

  const summary = await runLegacyServiceWorkerCleanup({
    appScopeUrl: appScope,
    serviceWorkerContainer: mockSwContainer,
    cacheStorage: mockCaches,
  });

  assert.equal(summary.executed, true);
  assert.deepEqual(summary.unregisteredScopes, ['https://koshti-ji.github.io/SSC-CGL/']);
  assert.deepEqual(summary.skippedScopes, ['https://koshti-ji.github.io/PORTFOLIO/']);
  assert.deepEqual(unregistered, ['https://koshti-ji.github.io/SSC-CGL/']);

  assert.equal(cacheMap.has('path-to-cgl-precache-app-path-to-cgl-v2'), false);
  assert.equal(cacheMap.has('path-to-cgl-precache-runtime-path-to-cgl-v2'), false);
  assert.equal(cacheMap.has('path-to-cgl-app-v1'), false);
  assert.equal(cacheMap.has('workbox-precache-v2-https://koshti-ji.github.io/SSC-CGL/'), false);

  // Unrelated origin caches & shared fonts MUST remain untouched
  assert.equal(cacheMap.has('workbox-precache-v2-https://koshti-ji.github.io/PORTFOLIO/'), true);
  assert.equal(cacheMap.has('other-app-v3-cache'), true);
  assert.equal(cacheMap.has('google-fonts-cache'), true);
});

test('runLegacyServiceWorkerCleanup is idempotent and safe when no SW or Cache API exists', async () => {
  const first = await runLegacyServiceWorkerCleanup({
    appScopeUrl: 'https://koshti-ji.github.io/SSC-CGL/',
    serviceWorkerContainer: null,
    cacheStorage: null,
  });
  const second = await runLegacyServiceWorkerCleanup({
    appScopeUrl: 'https://koshti-ji.github.io/SSC-CGL/',
    serviceWorkerContainer: { async getRegistrations() { return []; } },
    cacheStorage: { async keys() { return []; }, async delete() { return false; } },
  });

  assert.equal(first.executed, true);
  assert.deepEqual(first.unregisteredScopes, []);
  assert.deepEqual(first.deletedCaches, []);
  assert.equal(second.executed, true);
  assert.deepEqual(second.unregisteredScopes, []);
  assert.deepEqual(second.deletedCaches, []);
});
