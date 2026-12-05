/**
 * Path to CGL — Strict One-Time Sandboxed Guest Session Manager
 *
 * Security invariants:
 * 1. Guest sessions are NEVER stored in `localStorage` — strictly `sessionStorage`.
 * 2. Every guest session is bound to a single `roomId` + `roomCode` and marked single-use.
 * 3. Consuming/exiting immediately clears storage and records the `roomId` as consumed in
 *    `sessionStorage` so back-button/refresh cannot resurrect an expired guest room.
 * 4. Guests are strictly restricted to the active Group Exam Lobby, Active Exam, and
 *    that room's Result/Review page. Any attempt to visit dashboard, profile, solo tests,
 *    admin, analytics, or simulator routes is blocked.
 */

export const GUEST_SESSION_STORAGE_KEY = 'getcgl_guest_group_session_v1';
export const GUEST_CONSUMED_ROOMS_KEY = 'getcgl_guest_consumed_rooms_v1';

export interface OneTimeGuestSession {
  guestUid: string;
  displayName: string;
  roomId: string;
  roomCode: string;
  token: string;
  joinedAtMs: number;
  consumed?: boolean;
}

const GUEST_NAME_MIN_LEN = 2;
const GUEST_NAME_MAX_LEN = 32;

export function validateGuestDisplayName(raw: string): {
  ok: boolean;
  sanitized: string;
  error?: string;
} {
  const sanitized = String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (sanitized.length < GUEST_NAME_MIN_LEN) {
    return {
      ok: false,
      sanitized,
      error: `Please enter a Display Name (at least ${GUEST_NAME_MIN_LEN} characters).`,
    };
  }
  if (sanitized.length > GUEST_NAME_MAX_LEN) {
    return {
      ok: false,
      sanitized: sanitized.slice(0, GUEST_NAME_MAX_LEN),
      error: `Display Name must be ${GUEST_NAME_MAX_LEN} characters or fewer.`,
    };
  }
  if (!/^[\p{L}\p{N} ._-]+$/u.test(sanitized)) {
    return {
      ok: false,
      sanitized,
      error: 'Display Name can only contain letters, numbers, spaces, dots, hyphens, or underscores.',
    };
  }
  return { ok: true, sanitized };
}

function getSessionStorageSafe(storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null {
  if (storage) return storage;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    // ignore private browsing errors
  }
  return null;
}

function loadConsumedRoomIds(storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): Set<string> {
  const store = getSessionStorageSafe(storage);
  if (!store) return new Set();
  try {
    const raw = store.getItem(GUEST_CONSUMED_ROOMS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x): x is string => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function isGuestRoomConsumed(
  roomId: string,
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
): boolean {
  if (!roomId) return false;
  return loadConsumedRoomIds(storage).has(roomId);
}

export function saveOneTimeGuestSession(
  session: OneTimeGuestSession,
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
): void {
  const store = getSessionStorageSafe(storage);
  if (!store) return;
  try {
    store.setItem(
      GUEST_SESSION_STORAGE_KEY,
      JSON.stringify({
        guestUid: session.guestUid,
        displayName: session.displayName,
        roomId: session.roomId,
        roomCode: session.roomCode,
        token: session.token,
        joinedAtMs: session.joinedAtMs,
        consumed: false,
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function loadOneTimeGuestSession(
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
): OneTimeGuestSession | null {
  const store = getSessionStorageSafe(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(GUEST_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OneTimeGuestSession>;
    if (
      !parsed ||
      parsed.consumed === true ||
      typeof parsed.guestUid !== 'string' ||
      !parsed.guestUid.startsWith('guest_') ||
      typeof parsed.roomId !== 'string' ||
      !parsed.roomId ||
      typeof parsed.roomCode !== 'string' ||
      !parsed.roomCode ||
      typeof parsed.token !== 'string' ||
      !parsed.token ||
      typeof parsed.displayName !== 'string' ||
      !parsed.displayName
    ) {
      return null;
    }
    if (isGuestRoomConsumed(parsed.roomId, store)) {
      store.removeItem(GUEST_SESSION_STORAGE_KEY);
      return null;
    }
    return {
      guestUid: parsed.guestUid,
      displayName: parsed.displayName,
      roomId: parsed.roomId,
      roomCode: parsed.roomCode,
      token: parsed.token,
      joinedAtMs: typeof parsed.joinedAtMs === 'number' ? parsed.joinedAtMs : Date.now(),
      consumed: false,
    };
  } catch {
    return null;
  }
}

export function isGuestSessionValidForRoom(
  session: OneTimeGuestSession | null,
  roomId: string,
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
): boolean {
  if (!session || session.consumed) return false;
  if (!roomId || session.roomId !== roomId) return false;
  if (isGuestRoomConsumed(roomId, storage)) return false;
  return true;
}

/**
 * Permanently revokes the guest session for its room so it cannot be reused across tests
 * or resurrected after exit. Also clears any guest exam drafts from sessionStorage.
 */
export function markGuestSessionConsumedAndClear(
  roomId?: string,
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
): void {
  const store = getSessionStorageSafe(storage);
  if (store) {
    try {
      const existing = loadOneTimeGuestSession(store);
      const targetRoomId = roomId || existing?.roomId;
      if (targetRoomId) {
        const consumed = loadConsumedRoomIds(store);
        consumed.add(targetRoomId);
        store.setItem(GUEST_CONSUMED_ROOMS_KEY, JSON.stringify(Array.from(consumed).slice(-30)));
        store.removeItem(`getcgl_guest_draft_${targetRoomId}`);
      }
      store.removeItem(GUEST_SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  if (typeof localStorage !== 'undefined') {
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (!key) continue;
        if (
          key.startsWith('getcgl_exam_draft_v1_guest_') ||
          key.startsWith('getcgl_active_exam_v1_guest_')
        ) {
          toRemove.push(key);
        }
      }
      for (const k of toRemove) {
        localStorage.removeItem(k);
      }
    } catch {
      // ignore
    }
  }
}

/**
 * Strict Guest Route Guard.
 * Temporary guests may ONLY remain on the root path (or base path) for their active
 * Group Exam Lobby, Active Exam, and Result/Review screen.
 * Any attempt to visit `/om`, `/dest-simulator`, `/dashboard`, `/profile`, `/analytics`,
 * `/solo`, `/bookmarks`, `/history`, `/admin`, etc. is immediately rejected.
 */
const FORBIDDEN_GUEST_PATH_PATTERNS = [
  /\/om(?:\/|$)/i,
  /\/admin(?:\/|$)/i,
  /\/dest-simulator(?:\/|$)/i,
  /\/dashboard(?:\/|$)/i,
  /\/profile(?:\/|$)/i,
  /\/analytics(?:\/|$)/i,
  /\/history(?:\/|$)/i,
  /\/bookmarks(?:\/|$)/i,
  /\/solo(?:\/|$)/i,
  /\/syllabus(?:\/|$)/i,
  /\/vault(?:\/|$)/i,
  /\/settings(?:\/|$)/i,
];

export function isGuestRouteAllowed(
  pathname: string,
  hash: string = '',
  basePath: string = '/'
): boolean {
  const cleanPath = String(pathname || '/').replace(/\/+$/, '') || '/';
  const cleanBase = String(basePath || '/').replace(/\/+$/, '') || '/';
  const cleanHash = String(hash || '').trim();

  for (const rx of FORBIDDEN_GUEST_PATH_PATTERNS) {
    if (rx.test(cleanPath) || rx.test(cleanHash)) {
      return false;
    }
  }

  // Only root (or configured app base path, e.g., /SSC-CGL) or /group-exam is permitted
  const normalizedRel =
    cleanBase !== '/' && cleanPath.startsWith(cleanBase)
      ? cleanPath.slice(cleanBase.length) || '/'
      : cleanPath;

  if (normalizedRel === '/' || normalizedRel === '/index.html' || normalizedRel === '/group-exam') {
    return true;
  }
  return false;
}
