import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPasswordSecure,
  isLegacySha256Hash,
  PBKDF2_PREFIX,
  sha256Hex,
  timingSafeEqualHex,
  verifyPasswordHash,
} from './passwordHash';

test('hashPasswordSecure produces salted PBKDF2 hash within Firestore 128-char rule limit', async () => {
  const hashA = await hashPasswordSecure('admin', 'MasterPass#2026', 10_000);
  const hashB = await hashPasswordSecure('admin', 'MasterPass#2026', 10_000);

  assert.ok(hashA.startsWith(`${PBKDF2_PREFIX}$`));
  assert.ok(hashA.length <= 128, `Expected <=128 chars, got ${hashA.length}`);
  assert.notEqual(hashA, hashB, 'Each hash must use a fresh random salt');

  assert.equal(await verifyPasswordHash('admin', 'MasterPass#2026', hashA), true);
  assert.equal(await verifyPasswordHash('admin', 'MasterPass#2026', hashB), true);
  assert.equal(await verifyPasswordHash('admin', 'WrongPassword', hashA), false);
  // Cross-scope isolation: admin hash must not validate as vip hash
  assert.equal(await verifyPasswordHash('vip', 'MasterPass#2026', hashA), false);
});

test('verifyPasswordHash remains 100% backward-compatible with legacy SHA-256 Admin and VIP accounts', async () => {
  const legacyAdminHash = await sha256Hex('sankalp_admin_v1:oldAdmin123');
  const legacyVipHash = await sha256Hex('sankalp_vip_v1:damini888');

  assert.equal(isLegacySha256Hash(legacyAdminHash), true);
  assert.equal(isLegacySha256Hash(legacyVipHash), true);

  assert.equal(await verifyPasswordHash('admin', 'oldAdmin123', legacyAdminHash), true);
  assert.equal(await verifyPasswordHash('admin', 'wrongPass', legacyAdminHash), false);
  assert.equal(await verifyPasswordHash('vip', 'damini888', legacyVipHash), true);
  assert.equal(await verifyPasswordHash('vip', 'wrongPass', legacyVipHash), false);
  assert.equal(await verifyPasswordHash('vip', 'oldAdmin123', legacyAdminHash), false);
});

test('verifyPasswordHash rejects malformed or empty hashes safely', async () => {
  assert.equal(await verifyPasswordHash('admin', 'anything', ''), false);
  assert.equal(await verifyPasswordHash('admin', '', 'pbkdf2_v1$abcd$10000$00'), false);
  assert.equal(await verifyPasswordHash('admin', 'pass', 'pbkdf2_v1$nothex$10000$abcd'), false);
  assert.equal(await verifyPasswordHash('admin', 'pass', 'plain-text-password'), false);
  assert.equal(timingSafeEqualHex('abcd', 'abcd'), true);
  assert.equal(timingSafeEqualHex('abcd', 'abce'), false);
  assert.equal(timingSafeEqualHex('abc', 'abcd'), false);
});
