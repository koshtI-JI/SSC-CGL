import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GUEST_SESSION_STORAGE_KEY,
  isGuestRoomConsumed,
  isGuestRouteAllowed,
  isGuestSessionValidForRoom,
  loadOneTimeGuestSession,
  markGuestSessionConsumedAndClear,
  saveOneTimeGuestSession,
  validateGuestDisplayName,
  type OneTimeGuestSession,
} from './guestSession';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

test('validateGuestDisplayName accepts clean names and rejects empty/short/invalid characters', () => {
  assert.equal(validateGuestDisplayName('  Aarav   Sharma ').ok, true);
  assert.equal(validateGuestDisplayName('  Aarav   Sharma ').sanitized, 'Aarav Sharma');
  assert.equal(validateGuestDisplayName('Riya_99').ok, true);
  assert.equal(validateGuestDisplayName('A').ok, false);
  assert.equal(validateGuestDisplayName('').ok, false);
  assert.equal(validateGuestDisplayName('<script>alert(1)</script>').ok, false);
  assert.equal(validateGuestDisplayName('A'.repeat(40)).ok, false);
});

test('one-time guest session binds strictly to one roomId and expires permanently on consume', () => {
  const storage = createMemoryStorage();
  const session: OneTimeGuestSession = {
    guestUid: 'guest_abc123def456',
    displayName: 'Guest Vikram',
    roomId: 'grp_room_1',
    roomCode: 'ABCD-2345',
    token: 'signed.token',
    joinedAtMs: 1_700_000_000_000,
  };

  saveOneTimeGuestSession(session, storage);
  const loaded = loadOneTimeGuestSession(storage);
  assert.ok(loaded);
  assert.equal(loaded.guestUid, 'guest_abc123def456');
  assert.equal(isGuestSessionValidForRoom(loaded, 'grp_room_1', storage), true);
  assert.equal(isGuestSessionValidForRoom(loaded, 'grp_room_2', storage), false);

  // Consume & clear on exit
  markGuestSessionConsumedAndClear('grp_room_1', storage);
  assert.equal(storage.getItem(GUEST_SESSION_STORAGE_KEY), null);
  assert.equal(isGuestRoomConsumed('grp_room_1', storage), true);
  assert.equal(loadOneTimeGuestSession(storage), null);

  // Even if someone re-injects old payload into sessionStorage, consumed check rejects it
  saveOneTimeGuestSession(session, storage);
  assert.equal(loadOneTimeGuestSession(storage), null);
});

test('isGuestRouteAllowed blocks dashboard, profile, admin, dest-simulator, and solo routes', () => {
  assert.equal(isGuestRouteAllowed('/'), true);
  assert.equal(isGuestRouteAllowed('/group-exam'), true);
  assert.equal(isGuestRouteAllowed('/SSC-CGL/', '', '/SSC-CGL/'), true);

  assert.equal(isGuestRouteAllowed('/dashboard'), false);
  assert.equal(isGuestRouteAllowed('/profile'), false);
  assert.equal(isGuestRouteAllowed('/om'), false);
  assert.equal(isGuestRouteAllowed('/dest-simulator'), false);
  assert.equal(isGuestRouteAllowed('/analytics'), false);
  assert.equal(isGuestRouteAllowed('/history'), false);
  assert.equal(isGuestRouteAllowed('/bookmarks'), false);
  assert.equal(isGuestRouteAllowed('/solo'), false);
  assert.equal(isGuestRouteAllowed('/', '#/dashboard'), false);
  assert.equal(isGuestRouteAllowed('/', '#/om'), false);
  assert.equal(isGuestRouteAllowed('/', '#/dest-simulator'), false);
});
