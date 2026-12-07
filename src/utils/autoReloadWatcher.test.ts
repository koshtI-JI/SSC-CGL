import assert from 'node:assert/strict';
import test from 'node:test';
import {
  acquireExamReloadLock,
  AUTO_RELOAD_POLL_INTERVAL_MS,
  buildVersionJsonUrl,
  getPendingReloadBuildId,
  isExamSessionActive,
  PENDING_RELOAD_STORAGE_KEY,
  RELOADED_BUILD_STORAGE_KEY,
  resetExamReloadStateForTests,
  startLiveBuildWatcher,
  type CacheStorageKeysDeleteLike,
  type DocumentVisibilityLike,
  type ServiceWorkerEventsLike,
  type StorageLike,
  type WindowEventsLike,
} from './autoReloadWatcher';

function createMemoryStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v);
    },
    removeItem: (k) => {
      data.delete(k);
    },
  };
}

function createFakeWindow() {
  const listeners = new Map<string, Set<() => void>>();
  let intervalCallback: (() => void) | null = null;
  let intervalMs: number | null = null;
  let clearedIntervals = 0;

  const target: WindowEventsLike = {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    setInterval: ((fn: () => void, ms?: number) => {
      intervalCallback = fn;
      intervalMs = ms ?? null;
      return 1 as unknown as ReturnType<typeof setInterval>;
    }) as typeof setInterval,
    clearInterval: (() => {
      clearedIntervals += 1;
      intervalCallback = null;
    }) as typeof clearInterval,
    setTimeout,
    clearTimeout,
  };

  return {
    target,
    emit(type: string) {
      for (const fn of listeners.get(type) ?? []) fn();
    },
    tickInterval() {
      intervalCallback?.();
    },
    getIntervalMs: () => intervalMs,
    getClearedIntervals: () => clearedIntervals,
  };
}

function createFakeDocument(initialState: string = 'visible') {
  const listeners = new Map<string, Set<() => void>>();
  const target: DocumentVisibilityLike = {
    visibilityState: initialState,
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
  };
  return {
    target,
    setStateAndEmit(nextState: string) {
      target.visibilityState = nextState;
      for (const fn of listeners.get('visibilitychange') ?? []) fn();
    },
  };
}

function createJsonFetch(buildId: string, opts?: { status?: number; urls?: string[] }): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    opts?.urls?.push(String(input));
    assert.equal(init?.cache, 'no-store');
    const status = opts?.status ?? 200;
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => ({ buildId }),
    } as Response;
  }) as typeof fetch;
}

test('buildVersionJsonUrl normalizes base paths and appends cache-busting timestamp', () => {
  assert.equal(buildVersionJsonUrl('/SSC-CGL/', 1700000000000), '/SSC-CGL/version.json?t=1700000000000');
  assert.equal(buildVersionJsonUrl('/SSC-CGL', 1700000000001), '/SSC-CGL/version.json?t=1700000000001');
  assert.equal(buildVersionJsonUrl('/', 1700000000002), '/version.json?t=1700000000002');
});

test('startLiveBuildWatcher does not reload when remote buildId matches current buildId', async () => {
  resetExamReloadStateForTests();
  const storage = createMemoryStorage();
  const fakeWin = createFakeWindow();
  const fakeDoc = createFakeDocument('visible');
  const fetchedUrls: string[] = [];
  let reloads = 0;

  const handle = startLiveBuildWatcher({
    baseUrl: '/SSC-CGL/',
    currentBuildId: '1000',
    fetchImpl: createJsonFetch('1000', { urls: fetchedUrls }),
    storage,
    cacheStorage: null,
    serviceWorker: null,
    windowTarget: fakeWin.target,
    documentTarget: fakeDoc.target,
    reloadPage: () => {
      reloads += 1;
    },
    now: () => 123456,
  });

  await new Promise((r) => setTimeout(r, 10));
  assert.equal(reloads, 0);
  assert.equal(fetchedUrls[0], '/SSC-CGL/version.json?t=123456');
  assert.equal(fakeWin.getIntervalMs(), AUTO_RELOAD_POLL_INTERVAL_MS);

  const outcome = await handle.checkNow();
  assert.equal(outcome, 'up_to_date');
  assert.equal(reloads, 0);

  handle.stop();
  assert.equal(fakeWin.getClearedIntervals(), 1);
});

test('startLiveBuildWatcher clears Cache Storage, updates SW, guards loops via sessionStorage, and reloads on new buildId', async () => {
  resetExamReloadStateForTests();
  const storage = createMemoryStorage();
  const fakeWin = createFakeWindow();
  const fakeDoc = createFakeDocument('visible');
  const deletedCaches: string[] = [];
  let swUpdateCalls = 0;
  let reloads = 0;

  const cacheStorage: CacheStorageKeysDeleteLike = {
    keys: async () => ['cache-a', 'cache-b'],
    delete: async (k) => {
      deletedCaches.push(k);
      return true;
    },
  };
  const sw: ServiceWorkerEventsLike = {
    getRegistrations: async () => [
      {
        update: async () => {
          swUpdateCalls += 1;
        },
      },
    ],
  };

  const handle = startLiveBuildWatcher({
    baseUrl: '/SSC-CGL/',
    currentBuildId: '1000',
    fetchImpl: createJsonFetch('2000'),
    storage,
    cacheStorage,
    serviceWorker: sw,
    windowTarget: fakeWin.target,
    documentTarget: fakeDoc.target,
    reloadPage: () => {
      reloads += 1;
    },
  });

  await new Promise((r) => setTimeout(r, 15));
  assert.equal(reloads, 1);
  assert.deepEqual(deletedCaches, ['cache-a', 'cache-b']);
  assert.equal(swUpdateCalls, 1);
  assert.equal(storage.getItem(RELOADED_BUILD_STORAGE_KEY), '2000');

  // Loop guard: checking again for the same buildId must NOT trigger another reload
  const secondOutcome = await handle.checkNow();
  assert.equal(secondOutcome, 'skipped_loop_guard');
  assert.equal(reloads, 1);

  handle.stop();
});

test('startLiveBuildWatcher defers reload during active TcsIonTestEngine session and reloads once exam exits', async () => {
  resetExamReloadStateForTests();
  const storage = createMemoryStorage();
  const fakeWin = createFakeWindow();
  const fakeDoc = createFakeDocument('visible');
  let reloads = 0;

  const releaseExamLock = acquireExamReloadLock();
  assert.equal(isExamSessionActive(), true);

  const handle = startLiveBuildWatcher({
    baseUrl: '/SSC-CGL/',
    currentBuildId: '1000',
    fetchImpl: createJsonFetch('3000'),
    storage,
    cacheStorage: null,
    serviceWorker: null,
    windowTarget: fakeWin.target,
    documentTarget: fakeDoc.target,
    reloadPage: () => {
      reloads += 1;
    },
  });

  await new Promise((r) => setTimeout(r, 15));
  assert.equal(reloads, 0);
  assert.equal(storage.getItem(PENDING_RELOAD_STORAGE_KEY), '3000');
  assert.equal(getPendingReloadBuildId(storage), '3000');

  // Releasing exam lock automatically flushes the deferred reload
  releaseExamLock();
  assert.equal(isExamSessionActive(), false);
  await new Promise((r) => setTimeout(r, 20));

  assert.equal(reloads, 1);
  assert.equal(storage.getItem(RELOADED_BUILD_STORAGE_KEY), '3000');
  assert.equal(storage.getItem(PENDING_RELOAD_STORAGE_KEY), null);

  handle.stop();
});

test('controllerchange listener fires at most once and respects active exam deferral', async () => {
  resetExamReloadStateForTests();
  const storage = createMemoryStorage();
  const fakeWin = createFakeWindow();
  const fakeDoc = createFakeDocument('visible');
  let reloads = 0;
  const swState: { listener: (() => void) | null } = { listener: null };

  const sw: ServiceWorkerEventsLike = {
    addEventListener(type, fn) {
      if (type === 'controllerchange') swState.listener = fn;
    },
    removeEventListener(type, fn) {
      if (type === 'controllerchange' && swState.listener === fn) swState.listener = null;
    },
  };

  const releaseExamLock = acquireExamReloadLock();
  const handle = startLiveBuildWatcher({
    baseUrl: '/',
    currentBuildId: '1000',
    fetchImpl: createJsonFetch('1000'),
    storage,
    cacheStorage: null,
    serviceWorker: sw,
    windowTarget: fakeWin.target,
    documentTarget: fakeDoc.target,
    reloadPage: () => {
      reloads += 1;
    },
  });

  await new Promise((r) => setTimeout(r, 10));
  assert.ok(swState.listener, 'controllerchange listener must be attached');

  // Fire controllerchange while exam is active -> must defer
  swState.listener();
  assert.equal(reloads, 0);

  // Release exam lock -> deferred controllerchange reloads once
  releaseExamLock();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(reloads, 1);

  // Subsequent controllerchange must NOT reload a second time
  swState.listener();
  assert.equal(reloads, 1);

  handle.stop();
  assert.equal(swState.listener, null);
});

test('watcher re-checks on window focus, visibilitychange (visible only), and 30s interval', async () => {
  resetExamReloadStateForTests();
  const storage = createMemoryStorage();
  const fakeWin = createFakeWindow();
  const fakeDoc = createFakeDocument('hidden');
  let fetchCount = 0;

  const handle = startLiveBuildWatcher({
    baseUrl: '/',
    currentBuildId: '5000',
    fetchImpl: (async () => {
      fetchCount += 1;
      return { ok: true, status: 200, json: async () => ({ buildId: '5000' }) } as Response;
    }) as typeof fetch,
    storage,
    cacheStorage: null,
    serviceWorker: null,
    windowTarget: fakeWin.target,
    documentTarget: fakeDoc.target,
    reloadPage: () => {},
  });

  await new Promise((r) => setTimeout(r, 10));
  assert.equal(fetchCount, 1); // boot

  fakeWin.emit('focus');
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(fetchCount, 2); // focus

  fakeDoc.setStateAndEmit('hidden');
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(fetchCount, 2); // hidden ignored

  fakeDoc.setStateAndEmit('visible');
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(fetchCount, 3); // visible

  fakeWin.tickInterval();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(fetchCount, 4); // 30s interval

  handle.stop();
});
