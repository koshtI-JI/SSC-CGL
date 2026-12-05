import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildStagedStudentMigrationPlan,
  isValidImmutableAppUid,
  resolveAuthenticatedAppIdentity,
} from './authIdentityMapper';

test('resolveAuthenticatedAppIdentity preserves existing immutable student UIDs (damini_01, demo_123) regardless of Firebase Auth UID or email', () => {
  const daminiRes = resolveAuthenticatedAppIdentity({
    user: {
      authUid: 'fb_uid_random_9911',
      email: 'damini.changed.login@example.com',
      emailVerified: true,
    },
    expectedRole: 'student',
    identityDoc: {
      authUid: 'fb_uid_random_9911',
      appUid: 'damini_01',
      role: 'student',
      active: true,
    },
  });
  assert.equal(daminiRes.ok, true);
  assert.equal(daminiRes.role, 'student');
  assert.equal(daminiRes.appUid, 'damini_01');
  assert.equal(daminiRes.source, 'auth_identities_doc');

  const demoRes = resolveAuthenticatedAppIdentity({
    user: {
      authUid: 'fb_uid_random_8822',
      email: 'demo.student@example.com',
      emailVerified: true,
    },
    expectedRole: 'student',
    identityDoc: {
      authUid: 'fb_uid_random_8822',
      appUid: 'demo_123',
      role: 'student',
      active: true,
    },
  });
  assert.equal(demoRes.ok, true);
  assert.equal(demoRes.appUid, 'demo_123');
});

test('resolveAuthenticatedAppIdentity prevents client-side admin privilege escalation', () => {
  // Even if an identityDoc has role: 'admin', without server claim or /admins/{authUid} grant it MUST fail closed
  const escalated = resolveAuthenticatedAppIdentity({
    user: {
      authUid: 'fb_student_attacker',
      email: 'attacker@example.com',
      emailVerified: true,
      claims: {},
    },
    expectedRole: 'admin',
    identityDoc: {
      authUid: 'fb_student_attacker',
      appUid: 'admin',
      role: 'admin',
      active: true,
    },
    adminGrantDoc: null,
  });
  assert.equal(escalated.ok, false);

  // Inactive /admins/{authUid} doc MUST fail closed
  const pausedAdmin = resolveAuthenticatedAppIdentity({
    user: { authUid: 'fb_admin_1', emailVerified: true },
    expectedRole: 'admin',
    adminGrantDoc: { authUid: 'fb_admin_1', adminId: 'admin', active: false },
  });
  assert.equal(pausedAdmin.ok, false);

  // Mismatched authUid on /admins doc MUST fail closed
  const spoofedAdmin = resolveAuthenticatedAppIdentity({
    user: { authUid: 'fb_other_user', emailVerified: true },
    expectedRole: 'admin',
    adminGrantDoc: { authUid: 'fb_admin_1', adminId: 'admin', active: true },
  });
  assert.equal(spoofedAdmin.ok, false);

  // Valid server-managed custom claim OR active /admins/{authUid} doc succeeds
  const validClaimAdmin = resolveAuthenticatedAppIdentity({
    user: { authUid: 'fb_owner', emailVerified: true, claims: { admin: true } },
    expectedRole: 'admin',
  });
  assert.equal(validClaimAdmin.ok, true);
  assert.equal(validClaimAdmin.role, 'admin');
  assert.equal(validClaimAdmin.source, 'custom_claim');

  const validDocAdmin = resolveAuthenticatedAppIdentity({
    user: { authUid: 'fb_owner', emailVerified: true },
    expectedRole: 'admin',
    adminGrantDoc: { authUid: 'fb_owner', adminId: 'admin', active: true },
  });
  assert.equal(validDocAdmin.ok, true);
  assert.equal(validDocAdmin.role, 'admin');
  assert.equal(validDocAdmin.appUid, 'admin');
  assert.equal(validDocAdmin.source, 'admins_doc');
});

test('resolveAuthenticatedAppIdentity rejects unlinked, paused, mismatched, or malformed student mappings', () => {
  assert.equal(
    resolveAuthenticatedAppIdentity({
      user: { authUid: 'fb_unlinked' },
      expectedRole: 'student',
      identityDoc: null,
    }).ok,
    false
  );

  assert.equal(
    resolveAuthenticatedAppIdentity({
      user: { authUid: 'fb_paused' },
      expectedRole: 'student',
      identityDoc: { authUid: 'fb_paused', appUid: 'damini_01', role: 'student', active: false },
    }).ok,
    false
  );

  assert.equal(
    resolveAuthenticatedAppIdentity({
      user: { authUid: 'fb_a' },
      expectedRole: 'student',
      identityDoc: { authUid: 'fb_b', appUid: 'damini_01', role: 'student', active: true },
    }).ok,
    false
  );

  assert.equal(
    resolveAuthenticatedAppIdentity({
      user: { authUid: 'fb_bad_uid' },
      expectedRole: 'student',
      identityDoc: { authUid: 'fb_bad_uid', appUid: 'bad uid with spaces!', role: 'student', active: true },
    }).ok,
    false
  );
});

test('buildStagedStudentMigrationPlan preserves damini_01 and demo_123 without deriving UID from mutable loginId', () => {
  assert.equal(isValidImmutableAppUid('damini_01'), true);
  assert.equal(isValidImmutableAppUid('demo_123'), true);
  assert.equal(isValidImmutableAppUid('bad/path'), false);

  const plan = buildStagedStudentMigrationPlan([
    { uid: 'damini_01', loginId: 'damini_888' },
    { uid: 'demo_123', loginId: 'demo@123' },
  ]);
  assert.equal(plan.length, 2);
  assert.equal(plan[0].stableAppUid, 'damini_01');
  assert.equal(plan[0].derivesUidFromLoginId, false);
  assert.equal(plan[1].stableAppUid, 'demo_123');
  assert.equal(plan[1].preservesHistoricalRecords, true);
});
