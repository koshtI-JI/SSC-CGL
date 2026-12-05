/**
 * Password hashing & verification utilities using Web Crypto API (PBKDF2-SHA256).
 *
 * Format for new hashes:
 *   pbkdf2_v1$<16-hex-salt>$100000$<64-hex-derived-key>  (98 chars total, <= 128 Firestore rule limit)
 *
 * Legacy SHA-256 hashes (64 hex chars with static domain prefix) remain fully verifiable
 * so existing Admin and VIP accounts are never locked out.
 */

export type PasswordScope = 'admin' | 'vip';

export const PBKDF2_PREFIX = 'pbkdf2_v1';
export const PBKDF2_DEFAULT_ITERATIONS = 100_000;
export const PBKDF2_SALT_BYTES = 8; // 16 hex chars -> total string 98 chars <= 128 max
export const PBKDF2_KEY_BITS = 256; // 32 bytes -> 64 hex chars

const LEGACY_SCOPE_PREFIX: Record<PasswordScope, string> = {
  admin: 'sankalp_admin_v1:',
  vip: 'sankalp_vip_v1:',
};

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

export function isLegacySha256Hash(storedHash: string): boolean {
  return /^[0-9a-f]{64}$/i.test(storedHash.trim());
}

async function derivePbkdf2Hex(
  scope: PasswordScope,
  password: string,
  saltBytes: Uint8Array,
  iterations: number
): Promise<string> {
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(`${LEGACY_SCOPE_PREFIX[scope]}${password}`),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    PBKDF2_KEY_BITS
  );
  return bytesToHex(new Uint8Array(derived));
}

export async function hashPasswordSecure(
  scope: PasswordScope,
  password: string,
  iterations: number = PBKDF2_DEFAULT_ITERATIONS
): Promise<string> {
  const safeIterations = Math.max(10_000, Math.min(300_000, Math.round(iterations)));
  const saltBytes = new Uint8Array(PBKDF2_SALT_BYTES);
  crypto.getRandomValues(saltBytes);
  const saltHex = bytesToHex(saltBytes);
  const derivedHex = await derivePbkdf2Hex(scope, password, saltBytes, safeIterations);
  return `${PBKDF2_PREFIX}$${saltHex}$${safeIterations}$${derivedHex}`;
}

export async function verifyPasswordHash(
  scope: PasswordScope,
  password: string,
  storedHash: string
): Promise<boolean> {
  const cleanStored = (storedHash ?? '').trim();
  if (!cleanStored || !password) return false;

  if (cleanStored.startsWith(`${PBKDF2_PREFIX}$`)) {
    const parts = cleanStored.split('$');
    if (parts.length !== 4) return false;
    const [, saltHex, iterRaw, expectedHex] = parts;
    const iterations = Number(iterRaw);
    const saltBytes = hexToBytes(saltHex);
    if (
      !saltBytes ||
      saltBytes.length < 4 ||
      !Number.isFinite(iterations) ||
      iterations < 1_000 ||
      iterations > 1_000_000 ||
      !/^[0-9a-f]{64}$/i.test(expectedHex)
    ) {
      return false;
    }
    const derivedHex = await derivePbkdf2Hex(scope, password, saltBytes, Math.round(iterations));
    return timingSafeEqualHex(derivedHex.toLowerCase(), expectedHex.toLowerCase());
  }

  // Backward-compatible verification for existing SHA-256 accounts
  if (isLegacySha256Hash(cleanStored)) {
    const legacyDigest = await sha256Hex(`${LEGACY_SCOPE_PREFIX[scope]}${password}`);
    return timingSafeEqualHex(legacyDigest.toLowerCase(), cleanStored.toLowerCase());
  }

  return false;
}
