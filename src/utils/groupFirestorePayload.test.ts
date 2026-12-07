import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_FIRESTORE_GROUP_ROOM_STATUSES,
  buildParticipantMutableUpdatePayload,
  buildParticipantPayload,
  upsertFirestoreRecord,
} from './groupFirestorePayload';

test('upsertFirestoreRecord calls create() directly for a brand-new participant without attempting update()', async () => {
  const calls: string[] = [];
  const mode = await upsertFirestoreRecord({
    exists: async () => {
      calls.push('exists');
      return false;
    },
    create: async () => {
      calls.push('create');
    },
    update: async () => {
      calls.push('update');
      throw Object.assign(new Error('7 PERMISSION_DENIED: Missing or insufficient permissions.'), {
        code: 'permission-denied',
      });
    },
  });

  assert.equal(mode, 'created');
  assert.deepEqual(calls, ['exists', 'create']);
});

test('upsertFirestoreRecord calls update() directly for an existing participant', async () => {
  const calls: string[] = [];
  const mode = await upsertFirestoreRecord({
    exists: async () => {
      calls.push('exists');
      return true;
    },
    create: async () => {
      calls.push('create');
    },
    update: async () => {
      calls.push('update');
    },
  });

  assert.equal(mode, 'updated');
  assert.deepEqual(calls, ['exists', 'update']);
});

test('upsertFirestoreRecord falls back to update() if create() hits permission-denied due to concurrent creation', async () => {
  const calls: string[] = [];
  const mode = await upsertFirestoreRecord({
    exists: async () => {
      calls.push('exists');
      return null;
    },
    create: async () => {
      calls.push('create');
      throw Object.assign(new Error('Missing or insufficient permissions.'), {
        code: 'permission-denied',
      });
    },
    update: async () => {
      calls.push('update');
    },
  });

  assert.equal(mode, 'updated');
  assert.deepEqual(calls, ['exists', 'create', 'update']);
});

test('upsertFirestoreRecord falls back to create() if update() hits not-found or permission-denied', async () => {
  const calls: string[] = [];
  const mode = await upsertFirestoreRecord({
    exists: async () => {
      calls.push('exists');
      return true;
    },
    create: async () => {
      calls.push('create');
    },
    update: async () => {
      calls.push('update');
      throw Object.assign(new Error('No document to update'), {
        code: 'not-found',
      });
    },
  });

  assert.equal(mode, 'created');
  assert.deepEqual(calls, ['exists', 'update', 'create']);
});

test('upsertFirestoreRecord rethrows non-recoverable errors like quota exceeded', async () => {
  await assert.rejects(
    upsertFirestoreRecord({
      exists: async () => false,
      create: async () => {
        throw Object.assign(new Error('Quota exceeded'), { code: 'resource-exhausted' });
      },
      update: async () => {},
    }),
    /Quota exceeded/
  );
});

test('participant create and update payloads match firestore.rules allowed keys', () => {
  const stamp = { _sentinel: 'serverTimestamp' };
  const participant = {
    uid: 'guest_abc123',
    displayName: 'Test Guest',
    isHost: false,
    isGuest: true,
    ready: false,
    connected: true,
    joinedAtMs: 1700000000000,
    lastSeenAtMs: 1700000001000,
    submissionStatus: 'joined' as const,
  };

  const createPayload = buildParticipantPayload('grp_ABCD1234', participant, stamp);
  const requiredCreateKeys = [
    'roomId',
    'uid',
    'displayName',
    'isHost',
    'isGuest',
    'ready',
    'connected',
    'submissionStatus',
    'joinedAtMs',
    'lastSeenAtMs',
    'updatedAt',
  ];
  for (const key of requiredCreateKeys) {
    assert.ok(key in createPayload, `Missing required create key: ${key}`);
  }

  const updatePayload = buildParticipantMutableUpdatePayload(participant, stamp);
  const allowedUpdateKeys = new Set([
    'displayName',
    'ready',
    'connected',
    'submissionStatus',
    'submittedAtMs',
    'lastSeenAtMs',
    'updatedAt',
  ]);
  for (const key of Object.keys(updatePayload)) {
    assert.ok(allowedUpdateKeys.has(key), `Disallowed mutable participant key: ${key}`);
  }
});

test('groupRoomFirestore uses rule-compliant filtered queries for groupRooms, participants, and submissions', () => {
  assert.deepEqual(ALL_FIRESTORE_GROUP_ROOM_STATUSES, [
    'waiting',
    'ready',
    'running',
    'started',
    'completed',
    'cancelled',
    'expired',
  ]);

  const src = fs.readFileSync(
    path.resolve(process.cwd(), 'src/lib/groupRoomFirestore.ts'),
    'utf8'
  );
  // Ensure no bare getDocs(collection(db, 'groupRooms', ...)) or onSnapshot(collection(db, 'groupRooms', ...))
  assert.equal(
    /getDocs\(\s*collection\(\s*db\s*,\s*'groupRooms'/.test(src),
    false,
    'getDocs on groupRooms or subcollections must use where(...) to satisfy firestore.rules allow list'
  );
  assert.equal(
    /onSnapshot\(\s*collection\(\s*db\s*,\s*'groupRooms'/.test(src),
    false,
    'onSnapshot on groupRooms subcollections must use where(roomId, ==, roomId) to satisfy firestore.rules allow list'
  );
});

test('firestoreService has zero unfiltered getDocs/onSnapshot bare collection queries', () => {
  const src = fs.readFileSync(
    path.resolve(process.cwd(), 'src/lib/firestoreService.ts'),
    'utf8'
  );
  const bareMatch = src.match(/\b(getDocs|onSnapshot)\(\s*collection\([^)]+\)/);
  assert.equal(
    bareMatch,
    null,
    `Found bare collection query without query(..., where(...)): ${bareMatch?.[0] ?? ''}`
  );
});

