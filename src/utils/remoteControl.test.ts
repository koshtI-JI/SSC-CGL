import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyAuthoritativeRemoteControl,
  applyFailedRemoteControlCheck,
  buildRemoteControlUrl,
  createInitialRemoteControlState,
  evaluateControlWriteAuthorization,
  fetchRemoteControlDocument,
  loadPersistedRemoteControl,
  parseRemoteControlDocument,
  savePersistedRemoteControl,
  shouldBlockNormalAppUsage,
  validateControlWorkflowInputs,
  type StorageLike,
} from './remoteControl';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test('ACTIVE allows normal app access while MAINTENANCE and DISABLED block normal routes', () => {
  const initial = createInitialRemoteControlState('2.4.0', null, true);
  assert.equal(initial.status, 'ACTIVE');
  assert.equal(shouldBlockNormalAppUsage(initial), false);

  const maintDoc = parseRemoteControlDocument({
    status: 'MAINTENANCE',
    message: 'Scheduled maintenance until 6 PM IST.',
    updatedAt: '2026-11-18T10:00:00.000Z',
    policyVersion: 2,
  });
  assert.ok(maintDoc);
  const maintState = applyAuthoritativeRemoteControl(initial, maintDoc, '2.4.0', 1000);
  assert.equal(maintState.status, 'MAINTENANCE');
  assert.equal(shouldBlockNormalAppUsage(maintState), true);

  const disabledDoc = parseRemoteControlDocument({
    status: 'DISABLED',
    message: 'Application disabled by owner.',
    updatedAt: '2026-11-18T11:00:00.000Z',
    policyVersion: 3,
  });
  assert.ok(disabledDoc);
  const disabledState = applyAuthoritativeRemoteControl(maintState, disabledDoc, '2.4.0', 2000);
  assert.equal(disabledState.status, 'DISABLED');
  assert.equal(shouldBlockNormalAppUsage(disabledState), true);
});

test('previously received DISABLED state persists while offline and only authoritative ACTIVE restores access', () => {
  const storage = createMemoryStorage();
  const disabledDoc = parseRemoteControlDocument({
    status: 'DISABLED',
    message: 'Emergency shutdown active.',
    updatedAt: '2026-11-18T11:00:00.000Z',
    policyVersion: 4,
  })!;
  savePersistedRemoteControl({ document: disabledDoc, receivedAtMs: 5000 }, storage);

  // Device reloads while completely offline
  const persisted = loadPersistedRemoteControl(storage);
  assert.ok(persisted);
  let state = createInitialRemoteControlState('2.4.0', persisted, false, 9000);
  assert.equal(state.status, 'DISABLED');
  assert.equal(shouldBlockNormalAppUsage(state), true);

  // Failed network check while offline MUST NOT restore ACTIVE
  state = applyFailedRemoteControlCheck(state, 'Network offline', false, 12000);
  assert.equal(state.status, 'DISABLED');
  assert.equal(shouldBlockNormalAppUsage(state), true);

  // Authoritative ACTIVE response restores normal access cleanly
  const activeDoc = parseRemoteControlDocument({
    status: 'ACTIVE',
    message: '',
    updatedAt: '2026-11-18T12:00:00.000Z',
    policyVersion: 5,
  })!;
  state = applyAuthoritativeRemoteControl(state, activeDoc, '2.4.0', 15000);
  assert.equal(state.status, 'ACTIVE');
  assert.equal(shouldBlockNormalAppUsage(state), false);
});

test('malformed control payloads and failed fetches are rejected safely without corrupting state', async () => {
  assert.equal(parseRemoteControlDocument(null), null);
  assert.equal(parseRemoteControlDocument({ status: 'HACKED', updatedAt: '2026-11-18T00:00:00Z', policyVersion: 1 }), null);
  assert.equal(parseRemoteControlDocument({ status: 'ACTIVE', updatedAt: 'not-a-date', policyVersion: 1 }), null);
  assert.equal(parseRemoteControlDocument({ status: 'ACTIVE', updatedAt: '2026-11-18T00:00:00Z', policyVersion: 0 }), null);

  const mockMalformedFetch = (async () =>
    ({
      ok: true,
      status: 200,
      async json() {
        return { status: 'UNKNOWN_STATE' };
      },
    }) as Response) as unknown as typeof fetch;

  const badRes = await fetchRemoteControlDocument({
    baseUrl: '/SSC-CGL/',
    fetchImpl: mockMalformedFetch,
  });
  assert.equal(badRes.ok, false);

  const mockNetworkErrorFetch = (async () => {
    throw new Error('Failed to fetch');
  }) as unknown as typeof fetch;

  const errRes = await fetchRemoteControlDocument({
    baseUrl: '/SSC-CGL/',
    fetchImpl: mockNetworkErrorFetch,
  });
  assert.equal(errRes.ok, false);
});

test('buildRemoteControlUrl supports /SSC-CGL/ base path with cache busting', () => {
  assert.equal(
    buildRemoteControlUrl('/SSC-CGL/', 1700000000000),
    '/SSC-CGL/app-control.json?t=1700000000000'
  );
  assert.equal(
    buildRemoteControlUrl('/SSC-CGL', 1700000000000),
    '/SSC-CGL/app-control.json?t=1700000000000'
  );
});

test('students and frontend-only Admin sessions are rejected from direct remote control writes', () => {
  const studentAuth = evaluateControlWriteAuthorization({
    role: 'student',
    hasServerVerifiedAdminAuth: false,
  });
  assert.equal(studentAuth.authorized, false);

  const frontendAdminAuth = evaluateControlWriteAuthorization({
    role: 'admin',
    hasServerVerifiedAdminAuth: false,
  });
  assert.equal(frontendAdminAuth.authorized, false);
  assert.equal(frontendAdminAuth.recommendedChannel, 'github_actions_workflow_dispatch');

  const validInput = validateControlWorkflowInputs({
    status: 'MAINTENANCE',
    message: 'Upgrading mock datasets.',
    minimumAppVersion: '2.4.0',
  });
  assert.equal(validInput.ok, true);
  assert.equal(validInput.payload?.status, 'MAINTENANCE');

  const invalidInput = validateControlWorkflowInputs({
    status: 'DISABLED',
    message: '   ',
    minimumAppVersion: 'bad!!',
  });
  assert.equal(invalidInput.ok, false);
  assert.ok(invalidInput.errors.length >= 2);
});

test('offline-first study remains enabled by default; optional strict-online lease blocks only when explicitly enabled and expired', () => {
  const storage = createMemoryStorage();
  const activeWithLeaseOff = parseRemoteControlDocument({
    status: 'ACTIVE',
    message: '',
    updatedAt: '2026-11-18T00:00:00.000Z',
    policyVersion: 1,
    strictOnlineLease: { enabled: false, maxOfflineHours: 24 },
  })!;
  savePersistedRemoteControl({ document: activeWithLeaseOff, receivedAtMs: 1000 }, storage);
  const offlineDefault = createInitialRemoteControlState(
    '2.4.0',
    loadPersistedRemoteControl(storage),
    false,
    1000 + 200 * 60 * 60 * 1000
  );
  assert.equal(shouldBlockNormalAppUsage(offlineDefault), false);

  const activeWithLeaseOn = parseRemoteControlDocument({
    status: 'ACTIVE',
    message: '',
    updatedAt: '2026-11-18T00:00:00.000Z',
    policyVersion: 2,
    strictOnlineLease: { enabled: true, maxOfflineHours: 12 },
  })!;
  savePersistedRemoteControl({ document: activeWithLeaseOn, receivedAtMs: 1000 }, storage);
  const expiredLease = createInitialRemoteControlState(
    '2.4.0',
    loadPersistedRemoteControl(storage),
    false,
    1000 + 13 * 60 * 60 * 1000
  );
  assert.equal(expiredLease.leaseExpiredOffline, true);
  assert.equal(shouldBlockNormalAppUsage(expiredLease), true);
});
