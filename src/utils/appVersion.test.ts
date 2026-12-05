import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APP_CACHE_VERSION,
  APP_RELEASE_MODE,
  APP_VERSION,
  compareAppVersions,
  isVersionBelowMinimum,
  parseSemverCore,
} from './appVersion';

test('appVersion exposes non-empty build metadata defaults', () => {
  assert.ok(APP_VERSION.length > 0);
  assert.ok(APP_CACHE_VERSION.startsWith('path-to-cgl-'));
  assert.equal(APP_RELEASE_MODE, 'standard');
});

test('compareAppVersions and isVersionBelowMinimum handle semver strings accurately', () => {
  assert.deepEqual(parseSemverCore('2.4.0-abc1234'), [2, 4, 0]);
  assert.equal(compareAppVersions('2.3.9', '2.4.0'), -1);
  assert.equal(compareAppVersions('2.4.0', '2.4.0-sha123'), 0);
  assert.equal(compareAppVersions('2.5.1', '2.4.9'), 1);

  assert.equal(isVersionBelowMinimum('2.3.0', '2.4.0'), true);
  assert.equal(isVersionBelowMinimum('2.4.0', '2.4.0'), false);
  assert.equal(isVersionBelowMinimum('2.5.0', '2.4.0'), false);
  assert.equal(isVersionBelowMinimum('2.3.0', ''), false);
  assert.equal(isVersionBelowMinimum('2.3.0', undefined), false);
});
