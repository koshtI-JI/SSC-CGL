import test from 'node:test';
import assert from 'node:assert/strict';
import { planSyncDocMutation } from './syncReplayPlanner';

test('planSyncDocMutation uses updateDoc when remote document already exists to preserve immutable createdAt', () => {
  assert.equal(planSyncDocMutation({ remoteExists: true, entity: 'vipInvite' }), 'update');
  assert.equal(planSyncDocMutation({ remoteExists: true, entity: 'student' }), 'update');
  assert.equal(planSyncDocMutation({ remoteExists: true, entity: 'question' }), 'update');
  assert.equal(planSyncDocMutation({ remoteExists: true, entity: 'test' }), 'update');
  assert.equal(planSyncDocMutation({ remoteExists: true, entity: 'revisionItem' }), 'update');
  assert.equal(planSyncDocMutation({ remoteExists: true, entity: 'task' }), 'update');
  assert.equal(
    planSyncDocMutation({ remoteExists: true, entity: 'supportTicket', status: 'resolved' }),
    'update'
  );
  assert.equal(
    planSyncDocMutation({ remoteExists: true, entity: 'reportedQuery', status: 'resolved' }),
    'update'
  );
});

test('planSyncDocMutation creates new docs and performs create_then_resolve for offline-resolved tickets/reports', () => {
  assert.equal(planSyncDocMutation({ remoteExists: false, entity: 'student' }), 'create');
  assert.equal(
    planSyncDocMutation({ remoteExists: false, entity: 'supportTicket', status: 'open' }),
    'create'
  );
  assert.equal(
    planSyncDocMutation({ remoteExists: false, entity: 'supportTicket', status: 'resolved' }),
    'create_then_resolve'
  );
  assert.equal(
    planSyncDocMutation({ remoteExists: false, entity: 'reportedQuery', status: 'resolved' }),
    'create_then_resolve'
  );
});
