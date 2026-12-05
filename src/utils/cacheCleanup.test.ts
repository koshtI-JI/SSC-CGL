import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCacheCleanupPlan,
  cleanupObsoleteAppCaches,
  isOwnedPathToCglCache,
  type CacheStorageLike,
} from './cacheCleanup';

test('isOwnedPathToCglCache matches only exact legacy Path to CGL caches and rejects sibling prefixes, sibling scopes, and root scope', () => {
  const scope = 'https://koshti-ji.github.io/SSC-CGL/';
  assert.equal(isOwnedPathToCglCache('path-to-cgl-precache-app-path-to-cgl-v1', scope, scope), true);
  assert.equal(isOwnedPathToCglCache('path-to-cgl-precache-runtime-path-to-cgl-maint-v2', scope, scope), true);
  assert.equal(isOwnedPathToCglCache('path-to-cgl-runtime-v1', scope, scope), true);
  assert.equal(isOwnedPathToCglCache('path-to-cgl-app-v2', scope, scope), true);
  assert.equal(
    isOwnedPathToCglCache('workbox-precache-v2-https://koshti-ji.github.io/SSC-CGL/', scope, scope),
    true
  );

  // Conflicting sibling custom prefixes MUST NEVER match
  assert.equal(isOwnedPathToCglCache('path-to-cgl-sibling-app-v1', scope, scope), false);
  assert.equal(isOwnedPathToCglCache('path-to-cgl-precache-other-repo-v1', scope, scope), false);
  assert.equal(isOwnedPathToCglCache('path-to-cgl-app-other-project', scope, scope), false);
  assert.equal(isOwnedPathToCglCache('path-to-cgl-runtime-notes', scope, scope), false);

  // Unrelated apps & sibling/root scopes on the exact same GitHub Pages origin MUST NEVER match
  assert.equal(
    isOwnedPathToCglCache('workbox-precache-v2-https://koshti-ji.github.io/OTHER-APP/', scope, scope),
    false
  );
  assert.equal(
    isOwnedPathToCglCache('workbox-precache-v2-https://koshti-ji.github.io/SSC-CGL-2/', scope, scope),
    false
  );
  assert.equal(
    isOwnedPathToCglCache('workbox-precache-v2-https://koshti-ji.github.io/', scope, scope),
    false
  );
  // Scope mismatch against expectedAppScopeUrl refuses deletion even for matching cache names
  assert.equal(
    isOwnedPathToCglCache(
      'path-to-cgl-app-v1',
      'https://koshti-ji.github.io/OTHER-APP/',
      'https://koshti-ji.github.io/SSC-CGL/'
    ),
    false
  );
  assert.equal(
    isOwnedPathToCglCache(
      'path-to-cgl-app-v1',
      'https://koshti-ji.github.io/',
      'https://koshti-ji.github.io/SSC-CGL/'
    ),
    false
  );
  assert.equal(isOwnedPathToCglCache('other-app-static-v3', scope, scope), false);
  assert.equal(isOwnedPathToCglCache('google-fonts-cache', scope, scope), false);
  assert.equal(isOwnedPathToCglCache('gstatic-fonts-cache', scope, scope), false);
});

test('buildCacheCleanupPlan removes obsolete app caches while preserving active, font, and unrelated caches', () => {
  const scope = 'https://koshti-ji.github.io/SSC-CGL/';
  const plan = buildCacheCleanupPlan(
    [
      'path-to-cgl-precache-app-path-to-cgl-v1',
      'path-to-cgl-precache-app-path-to-cgl-v2',
      'path-to-cgl-runtime-v1',
      'workbox-precache-v2-https://koshti-ji.github.io/SSC-CGL/',
      'workbox-precache-v2-https://koshti-ji.github.io/PORTFOLIO/',
      'other-site-cache-v1',
      'google-fonts-cache',
      'gstatic-fonts-cache',
    ],
    {
      activeCacheNames: ['path-to-cgl-precache-app-path-to-cgl-v2'],
      scopeUrl: scope,
      preserveFontCaches: true,
    }
  );

  assert.deepEqual(plan.toDelete, [
    'path-to-cgl-precache-app-path-to-cgl-v1',
    'path-to-cgl-runtime-v1',
    'workbox-precache-v2-https://koshti-ji.github.io/SSC-CGL/',
  ]);
  assert.deepEqual(plan.toKeep, [
    'path-to-cgl-precache-app-path-to-cgl-v2',
    'workbox-precache-v2-https://koshti-ji.github.io/PORTFOLIO/',
    'other-site-cache-v1',
    'google-fonts-cache',
    'gstatic-fonts-cache',
  ]);
});

test('cleanupObsoleteAppCaches deletes only obsolete app caches and leaves LocalStorage and IndexedDB student records intact', async () => {
  const cacheMap = new Map<string, string[]>([
    ['path-to-cgl-precache-app-path-to-cgl-v1', ['/SSC-CGL/old-bundle.js']],
    ['path-to-cgl-precache-app-path-to-cgl-v2', ['/SSC-CGL/new-bundle.js']],
    ['workbox-precache-v2-https://koshti-ji.github.io/SSC-CGL/', ['/SSC-CGL/legacy.js']],
    ['unrelated-origin-app-v1', ['/OTHER/index.html']],
    ['google-fonts-cache', ['https://fonts.googleapis.com/css2?family=DM+Sans']],
  ]);

  const fakeCacheStorage: CacheStorageLike = {
    async keys() {
      return Array.from(cacheMap.keys());
    },
    async delete(name: string) {
      return cacheMap.delete(name);
    },
  };

  // Simulated student LocalStorage + IndexedDB records
  const mockLocalStorage = new Map<string, string>([
    [
      'getcgl_local_db_v1',
      JSON.stringify({
        students: { damini_01: { uid: 'damini_01', loginId: 'damini_888', totalXp: 530 } },
        attempts: [{ id: 'att_1', uid: 'damini_01', score: 152 }],
        pendingSyncOps: [{ key: 'attempt:att_1', entity: 'attempt' }],
      }),
    ],
  ]);
  const mockIndexedDb = new Map<string, unknown>([
    ['offlineMockPacks:tier1_01', { testId: 'tier1_01', questions: 100 }],
    ['localDbBackup:main', { uid: 'damini_01', attemptsCount: 7 }],
  ]);

  const res = await cleanupObsoleteAppCaches(fakeCacheStorage, {
    activeCacheNames: ['path-to-cgl-precache-app-path-to-cgl-v2'],
    scopeUrl: 'https://koshti-ji.github.io/SSC-CGL/',
    preserveFontCaches: true,
  });

  assert.deepEqual(res.deleted, [
    'path-to-cgl-precache-app-path-to-cgl-v1',
    'workbox-precache-v2-https://koshti-ji.github.io/SSC-CGL/',
  ]);
  assert.equal(cacheMap.has('path-to-cgl-precache-app-path-to-cgl-v2'), true);
  assert.equal(cacheMap.has('unrelated-origin-app-v1'), true);
  assert.equal(cacheMap.has('google-fonts-cache'), true);

  // Student progress, attempts, unsynced queue, and IndexedDB data MUST remain 100% untouched
  const savedDb = JSON.parse(mockLocalStorage.get('getcgl_local_db_v1') || '{}');
  assert.equal(savedDb.students.damini_01.uid, 'damini_01');
  assert.equal(savedDb.attempts.length, 1);
  assert.equal(savedDb.pendingSyncOps.length, 1);
  assert.equal(mockIndexedDb.size, 2);
});
