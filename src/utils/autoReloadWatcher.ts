export const AUTO_RELOAD_POLL_INTERVAL_MS = 30_000;
export const RELOADED_BUILD_STORAGE_KEY = 'getcgl_reloaded_build_id_v1';
export const PENDING_RELOAD_STORAGE_KEY = 'getcgl_pending_reload_build_id_v1';
const CONTROLLER_CHANGE_SENTINEL = 'sw-controllerchange';

export type AutoReloadCheckOutcome =
  | 'skipped_inactive'
  | 'skipped_inflight'
  | 'up_to_date'
  | 'fetch_failed'
  | 'invalid_payload'
  | 'skipped_loop_guard'
  | 'deferred_exam_active'
  | 'reloaded';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface CacheStorageKeysDeleteLike {
  keys(): Promise<string[]>;
  delete(cacheName: string): Promise<boolean>;
}

export interface ServiceWorkerUpdateRegLike {
  update?: () => Promise<unknown>;
}

export interface ServiceWorkerEventsLike {
  getRegistrations?: () => Promise<readonly ServiceWorkerUpdateRegLike[]>;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

export interface WindowEventsLike {
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
  setInterval: typeof setInterval;
  clearInterval: typeof clearInterval;
  setTimeout: typeof setTimeout;
  clearTimeout: typeof clearTimeout;
}

export interface DocumentVisibilityLike {
  visibilityState: string;
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

export interface LiveBuildWatcherOptions {
  baseUrl?: string;
  currentBuildId?: string;
  pollIntervalMs?: number;
  fetchImpl?: typeof fetch;
  storage?: StorageLike | null;
  cacheStorage?: CacheStorageKeysDeleteLike | null;
  serviceWorker?: ServiceWorkerEventsLike | null;
  windowTarget?: WindowEventsLike | null;
  documentTarget?: DocumentVisibilityLike | null;
  reloadPage?: () => void;
  now?: () => number;
}

export interface LiveBuildWatcherHandle {
  checkNow: () => Promise<AutoReloadCheckOutcome>;
  stop: () => void;
}

let activeExamLockCount = 0;
let pendingBuildIdInMemory: string | null = null;
let flushPendingReloadHandler: (() => Promise<void>) | null = null;
let scheduledFlushTimer: ReturnType<typeof setTimeout> | null = null;

function readStorageSafe(storage: StorageLike | null | undefined, key: string): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorageSafe(storage: StorageLike | null | undefined, key: string, value: string): void {
  if (!storage) return;
  try {
    storage.setItem(key, value);
  } catch {
    // Ignore restricted storage errors (e.g. private browsing)
  }
}

function removeStorageSafe(storage: StorageLike | null | undefined, key: string): void {
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // Ignore restricted storage errors
  }
}

export function buildVersionJsonUrl(baseUrl: string = '/', nowMs: number = Date.now()): string {
  const trimmed = (baseUrl || '/').trim() || '/';
  const normalizedBase = trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
  const ts = Number.isFinite(nowMs) ? Math.floor(nowMs) : Date.now();
  return `${normalizedBase}version.json?t=${ts}`;
}

export function isExamSessionActive(): boolean {
  return activeExamLockCount > 0;
}

export function getPendingReloadBuildId(storage?: StorageLike | null): string | null {
  if (pendingBuildIdInMemory) return pendingBuildIdInMemory;
  const resolvedStorage =
    storage !== undefined
      ? storage
      : typeof sessionStorage !== 'undefined'
        ? sessionStorage
        : null;
  return readStorageSafe(resolvedStorage, PENDING_RELOAD_STORAGE_KEY);
}

/**
 * Registers an active timed-exam lock (e.g. while TcsIonTestEngine is mounted)
 * so automatic live-build reloads are deferred until the exam session ends.
 * Returns an idempotent release callback that flushes any pending reload once
 * all exam locks are released.
 */
export function acquireExamReloadLock(): () => void {
  activeExamLockCount += 1;
  let released = false;

  return () => {
    if (released) return;
    released = true;
    activeExamLockCount = Math.max(0, activeExamLockCount - 1);

    if (activeExamLockCount === 0 && flushPendingReloadHandler) {
      const hasPending = Boolean(getPendingReloadBuildId());
      if (hasPending) {
        if (scheduledFlushTimer !== null) {
          clearTimeout(scheduledFlushTimer);
        }
        scheduledFlushTimer = setTimeout(() => {
          scheduledFlushTimer = null;
          if (activeExamLockCount === 0 && flushPendingReloadHandler) {
            void flushPendingReloadHandler();
          }
        }, 0);
      }
    }
  };
}

/**
 * Test helper to guarantee clean module state between unit tests.
 */
export function resetExamReloadStateForTests(): void {
  activeExamLockCount = 0;
  pendingBuildIdInMemory = null;
  flushPendingReloadHandler = null;
  if (scheduledFlushTimer !== null) {
    clearTimeout(scheduledFlushTimer);
    scheduledFlushTimer = null;
  }
}

async function clearBrowserCachesAndUpdateSw(
  cacheStorage: CacheStorageKeysDeleteLike | null,
  serviceWorker: ServiceWorkerEventsLike | null
): Promise<void> {
  if (cacheStorage && typeof cacheStorage.keys === 'function' && typeof cacheStorage.delete === 'function') {
    try {
      const keys = await cacheStorage.keys();
      await Promise.all(
        keys.map(async (key) => {
          try {
            await cacheStorage.delete(key);
          } catch {
            // Continue deleting remaining caches
          }
        })
      );
    } catch {
      // Ignore Cache Storage errors in restricted environments
    }
  }

  if (serviceWorker && typeof serviceWorker.getRegistrations === 'function') {
    try {
      const registrations = await serviceWorker.getRegistrations();
      await Promise.all(
        registrations.map(async (reg) => {
          try {
            if (typeof reg.update === 'function') {
              await reg.update();
            }
          } catch {
            // Ignore individual SW update failures
          }
        })
      );
    } catch {
      // Ignore Service Worker access errors
    }
  }
}

/**
 * Starts the live-browser cache-busting build watcher:
 * - Checks `${BASE_URL}version.json?t=${Date.now()}` with `cache: 'no-store'` on boot,
 *   window `focus`, `visibilitychange` (`visible`), and every 30 seconds.
 * - Guards against reload loops using `sessionStorage`.
 * - Clears Cache Storage (`caches.keys()`) and triggers `reg.update()` before reloading.
 * - Attaches a single-fire `navigator.serviceWorker` `controllerchange` listener.
 * - Defers reload whenever a student is inside an active timed exam (`acquireExamReloadLock`).
 */
export function startLiveBuildWatcher(
  options: LiveBuildWatcherOptions = {}
): LiveBuildWatcherHandle {
  const baseUrl = options.baseUrl ?? '/';
  const currentBuildId = (options.currentBuildId ?? '').trim();
  const pollIntervalMs = options.pollIntervalMs ?? AUTO_RELOAD_POLL_INTERVAL_MS;
  const fetcher = options.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);
  const storage =
    options.storage !== undefined
      ? options.storage
      : typeof sessionStorage !== 'undefined'
        ? sessionStorage
        : null;
  const cacheStorage =
    options.cacheStorage !== undefined
      ? options.cacheStorage
      : typeof caches !== 'undefined'
        ? caches
        : null;
  const serviceWorker =
    options.serviceWorker !== undefined
      ? options.serviceWorker
      : typeof navigator !== 'undefined' && 'serviceWorker' in navigator
        ? navigator.serviceWorker
        : null;
  const windowTarget: WindowEventsLike | null =
    options.windowTarget !== undefined
      ? options.windowTarget
      : typeof window !== 'undefined'
        ? window
        : null;
  const documentTarget: DocumentVisibilityLike | null =
    options.documentTarget !== undefined
      ? options.documentTarget
      : typeof document !== 'undefined'
        ? document
        : null;
  const reloadPage =
    options.reloadPage ??
    (() => {
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    });
  const now = options.now ?? (() => Date.now());

  if (!currentBuildId || !fetcher) {
    return {
      checkNow: async () => 'skipped_inactive',
      stop: () => {},
    };
  }

  let stopped = false;
  let inFlight = false;
  let controllerReloaded = false;

  const performCacheBustReload = async (targetBuildId: string): Promise<'skipped_loop_guard' | 'reloaded'> => {
    const lastReloaded = readStorageSafe(storage, RELOADED_BUILD_STORAGE_KEY);
    if (lastReloaded === targetBuildId) {
      pendingBuildIdInMemory = null;
      removeStorageSafe(storage, PENDING_RELOAD_STORAGE_KEY);
      return 'skipped_loop_guard';
    }

    writeStorageSafe(storage, RELOADED_BUILD_STORAGE_KEY, targetBuildId);
    pendingBuildIdInMemory = null;
    removeStorageSafe(storage, PENDING_RELOAD_STORAGE_KEY);

    await clearBrowserCachesAndUpdateSw(cacheStorage, serviceWorker);
    if (!stopped) {
      reloadPage();
    }
    return 'reloaded';
  };

  const flushDeferredReload = async (): Promise<void> => {
    if (stopped || isExamSessionActive()) return;
    const pendingId =
      pendingBuildIdInMemory ?? readStorageSafe(storage, PENDING_RELOAD_STORAGE_KEY);
    if (!pendingId) return;

    if (pendingId === CONTROLLER_CHANGE_SENTINEL) {
      if (controllerReloaded) return;
      controllerReloaded = true;
      pendingBuildIdInMemory = null;
      removeStorageSafe(storage, PENDING_RELOAD_STORAGE_KEY);
      reloadPage();
      return;
    }

    if (pendingId === currentBuildId) {
      pendingBuildIdInMemory = null;
      removeStorageSafe(storage, PENDING_RELOAD_STORAGE_KEY);
      return;
    }

    await performCacheBustReload(pendingId);
  };

  flushPendingReloadHandler = flushDeferredReload;

  const checkNow = async (): Promise<AutoReloadCheckOutcome> => {
    if (stopped) return 'skipped_inactive';
    if (inFlight) return 'skipped_inflight';
    inFlight = true;

    try {
      const url = buildVersionJsonUrl(baseUrl, now());
      const res = await fetcher(url, { cache: 'no-store' });
      if (!res.ok) {
        return 'fetch_failed';
      }
      const data = (await res.json()) as { buildId?: unknown } | null;
      const remoteBuildId =
        data && typeof data.buildId === 'string' ? data.buildId.trim() : '';
      if (!remoteBuildId) {
        return 'invalid_payload';
      }

      if (remoteBuildId === currentBuildId) {
        pendingBuildIdInMemory = null;
        removeStorageSafe(storage, PENDING_RELOAD_STORAGE_KEY);
        return 'up_to_date';
      }

      const lastReloaded = readStorageSafe(storage, RELOADED_BUILD_STORAGE_KEY);
      if (lastReloaded === remoteBuildId) {
        return 'skipped_loop_guard';
      }

      if (isExamSessionActive()) {
        pendingBuildIdInMemory = remoteBuildId;
        writeStorageSafe(storage, PENDING_RELOAD_STORAGE_KEY, remoteBuildId);
        return 'deferred_exam_active';
      }

      return await performCacheBustReload(remoteBuildId);
    } catch {
      return 'fetch_failed';
    } finally {
      inFlight = false;
    }
  };

  const onFocus = () => {
    void checkNow();
  };

  const onVisibilityChange = () => {
    if (documentTarget?.visibilityState === 'visible') {
      void checkNow();
    }
  };

  const onControllerChange = () => {
    if (stopped || controllerReloaded) return;
    if (isExamSessionActive()) {
      pendingBuildIdInMemory = pendingBuildIdInMemory ?? CONTROLLER_CHANGE_SENTINEL;
      writeStorageSafe(storage, PENDING_RELOAD_STORAGE_KEY, pendingBuildIdInMemory);
      return;
    }
    controllerReloaded = true;
    reloadPage();
  };

  windowTarget?.addEventListener('focus', onFocus);
  documentTarget?.addEventListener('visibilitychange', onVisibilityChange);
  serviceWorker?.addEventListener?.('controllerchange', onControllerChange);

  const intervalId = windowTarget
    ? windowTarget.setInterval(() => {
        void checkNow();
      }, pollIntervalMs)
    : null;

  // Check immediately on boot (also flushes any persisted pending reload if safe)
  if (!isExamSessionActive()) {
    const existingPending = readStorageSafe(storage, PENDING_RELOAD_STORAGE_KEY);
    if (existingPending && existingPending !== currentBuildId && existingPending !== CONTROLLER_CHANGE_SENTINEL) {
      pendingBuildIdInMemory = existingPending;
    }
  }
  void checkNow();

  return {
    checkNow,
    stop: () => {
      stopped = true;
      windowTarget?.removeEventListener('focus', onFocus);
      documentTarget?.removeEventListener('visibilitychange', onVisibilityChange);
      serviceWorker?.removeEventListener?.('controllerchange', onControllerChange);
      if (intervalId !== null && windowTarget) {
        windowTarget.clearInterval(intervalId);
      }
      if (flushPendingReloadHandler === flushDeferredReload) {
        flushPendingReloadHandler = null;
      }
    },
  };
}
