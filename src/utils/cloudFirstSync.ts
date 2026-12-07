import type { FailedSyncOp, PendingSyncOp } from './localFallbackStore';

export const BASE_SYNC_BACKOFF_MS = 2_000;
export const MAX_SYNC_BACKOFF_MS = 60_000;
export const MAX_SYNC_RETRY_ATTEMPTS = 5;

export type SyncHealthStatus =
  | 'synced'
  | 'syncing'
  | 'pending'
  | 'offline'
  | 'quota_limited'
  | 'failed';

export interface SyncHealthState {
  status: SyncHealthStatus;
  pendingCount: number;
  failedCount: number;
  lastSyncAtMs: number | null;
  lastError: string | null;
  isSyncing: boolean;
}

export interface ErrorClassification {
  kind: 'transient' | 'permanent';
  code: string;
  message: string;
  quotaBlocked: boolean;
}

export function extractErrorMessage(err: unknown): { code: string; message: string } {
  if (!err) return { code: 'unknown', message: 'Unknown error' };
  if (err instanceof Error) {
    const code =
      typeof (err as { code?: unknown }).code === 'string'
        ? String((err as { code?: unknown }).code)
        : err.name || 'error';
    return { code, message: err.message || 'Operation failed' };
  }
  if (typeof err === 'object') {
    const obj = err as { code?: unknown; message?: unknown };
    const code = typeof obj.code === 'string' ? obj.code : 'unknown';
    const message =
      typeof obj.message === 'string' ? obj.message : JSON.stringify(err);
    return { code, message };
  }
  return { code: 'unknown', message: String(err) };
}

export function classifySyncFailure(err: unknown): ErrorClassification {
  const { code, message } = extractErrorMessage(err);
  const lowerCode = code.toLowerCase();
  const lowerMsg = message.toLowerCase();

  const quotaBlocked =
    lowerCode.includes('resource-exhausted') ||
    lowerMsg.includes('resource-exhausted') ||
    lowerMsg.includes('quota limit exceeded') ||
    lowerMsg.includes('quota exceeded') ||
    lowerMsg.includes('free daily write units');

  const transient =
    quotaBlocked ||
    lowerCode.includes('unavailable') ||
    lowerCode.includes('deadline-exceeded') ||
    lowerCode.includes('aborted') ||
    lowerCode.includes('remotewritetimeouterror') ||
    lowerMsg.includes('timed out') ||
    lowerMsg.includes('client is offline') ||
    lowerMsg.includes('network error') ||
    lowerMsg.includes('failed to fetch') ||
    lowerMsg.includes('unavailable');

  return {
    kind: transient ? 'transient' : 'permanent',
    code,
    message: message.slice(0, 240),
    quotaBlocked,
  };
}

export function computeSyncBackoffDelayMs(attempts: number): number {
  const safeAttempts = Math.max(1, Math.round(attempts));
  const raw = BASE_SYNC_BACKOFF_MS * Math.pow(2, safeAttempts - 1);
  return Math.min(MAX_SYNC_BACKOFF_MS, raw);
}

export function isPendingOpReadyForRetry(
  op: PendingSyncOp,
  nowMs: number = Date.now(),
  force: boolean = false
): boolean {
  if (force) return true;
  if (!op.nextRetryAtMs || !Number.isFinite(op.nextRetryAtMs)) return true;
  return nowMs >= op.nextRetryAtMs;
}

export function recordTransientOpRetry(
  op: PendingSyncOp,
  errorMessage: string,
  nowMs: number = Date.now()
): { updatedOp?: PendingSyncOp; quarantinedOp?: FailedSyncOp } {
  const nextAttempts = (op.attempts ?? 0) + 1;
  if (nextAttempts >= MAX_SYNC_RETRY_ATTEMPTS) {
    return {
      quarantinedOp: {
        ...op,
        attempts: nextAttempts,
        lastAttemptAtMs: nowMs,
        lastError: errorMessage.slice(0, 240),
        errorCode: 'max_retries_exceeded',
        errorMessage: errorMessage.slice(0, 240),
        failedAtMs: nowMs,
        permanent: false,
      },
    };
  }
  const delay = computeSyncBackoffDelayMs(nextAttempts);
  return {
    updatedOp: {
      ...op,
      attempts: nextAttempts,
      lastAttemptAtMs: nowMs,
      nextRetryAtMs: nowMs + delay,
      lastError: errorMessage.slice(0, 240),
    },
  };
}

export function toPermanentFailedOp(
  op: PendingSyncOp,
  errorCode: string,
  errorMessage: string,
  nowMs: number = Date.now()
): FailedSyncOp {
  return {
    ...op,
    attempts: (op.attempts ?? 0) + 1,
    lastAttemptAtMs: nowMs,
    lastError: errorMessage.slice(0, 240),
    errorCode: errorCode.slice(0, 64),
    errorMessage: errorMessage.slice(0, 240),
    failedAtMs: nowMs,
    permanent: true,
  };
}

export function requeueFailedOpsForRetry(
  failedOps: readonly FailedSyncOp[],
  pendingOps: readonly PendingSyncOp[],
  targetKey?: string,
  nowMs: number = Date.now()
): { nextPendingOps: PendingSyncOp[]; nextFailedOps: FailedSyncOp[]; requeuedCount: number } {
  const toMove = targetKey
    ? failedOps.filter((f) => f.key === targetKey)
    : [...failedOps];
  if (toMove.length === 0) {
    return {
      nextPendingOps: [...pendingOps],
      nextFailedOps: [...failedOps],
      requeuedCount: 0,
    };
  }
  const movedKeys = new Set(toMove.map((m) => m.key));
  const nextFailedOps = failedOps.filter((f) => !movedKeys.has(f.key));
  const existingFiltered = pendingOps.filter((p) => !movedKeys.has(p.key));
  const resetOps: PendingSyncOp[] = toMove.map((item) => ({
    key: item.key,
    entity: item.entity,
    docId: item.docId,
    ...(item.uid ? { uid: item.uid } : {}),
    queuedAtMs: nowMs,
    attempts: 0,
    nextRetryAtMs: nowMs,
  }));
  return {
    nextPendingOps: [...existingFiltered, ...resetOps],
    nextFailedOps,
    requeuedCount: resetOps.length,
  };
}

export const AUTO_RECOVERY_TRANSIENT_COOLDOWN_MS = 60_000;
export const AUTO_RECOVERY_PERMANENT_COOLDOWN_MS = 5 * 60_000;

const SYNC_ENTITY_PRIORITY: Record<PendingSyncOp['entity'], number> = {
  adminCredentials: 0,
  scoring: 0,
  platformConfig: 0,
  vipInvite: 0,
  student: 1,
  question: 2,
  dynamicQuestion: 2,
  task: 2,
  correctedQuestionOverride: 2,
  test: 3,
  attempt: 4,
  leaderboard: 4,
  xpLedger: 4,
  revisionItem: 4,
  dailyStats: 4,
  permanentDailyReport: 4,
  aiUsageStat: 4,
  supportTicket: 4,
  reportedQuery: 4,
  vipInviteDelete: 5,
  questionDelete: 5,
  testDelete: 5,
  taskDelete: 5,
  revisionItemDelete: 5,
};

/**
 * Orders queued sync operations so parent documents (students, questions, tests)
 * always sync before dependent records (attempts, revision items, deletes).
 */
export function sortPendingOpsByDependency(
  ops: readonly PendingSyncOp[]
): PendingSyncOp[] {
  return [...ops].sort((a, b) => {
    const prioDiff = (SYNC_ENTITY_PRIORITY[a.entity] ?? 4) - (SYNC_ENTITY_PRIORITY[b.entity] ?? 4);
    if (prioDiff !== 0) return prioDiff;
    return (a.queuedAtMs ?? 0) - (b.queuedAtMs ?? 0);
  });
}

/**
 * Computes milliseconds until the next queued op is ready for automatic background retry.
 * Returns 0 if at least one op is ready right now, or null if the queue is empty.
 */
export function getNextSyncRetryDelayMs(
  pendingOps: readonly PendingSyncOp[],
  nowMs: number = Date.now()
): number | null {
  if (pendingOps.length === 0) return null;
  let earliestMs = Infinity;
  for (const op of pendingOps) {
    const targetMs =
      op.nextRetryAtMs && Number.isFinite(op.nextRetryAtMs) ? op.nextRetryAtMs : nowMs;
    if (targetMs <= nowMs) return 0;
    if (targetMs < earliestMs) earliestMs = targetMs;
  }
  if (!Number.isFinite(earliestMs)) return 0;
  return Math.max(500, Math.min(MAX_SYNC_BACKOFF_MS, earliestMs - nowMs));
}

/**
 * Selects quarantined failed operations that are eligible for automatic background
 * self-healing (transient failures after cooldown, plus bounded one-time recovery
 * for previously permanent failures after rule/schema fixes).
 */
export function selectAutoRecoverableFailedOps(
  failedOps: readonly FailedSyncOp[],
  options?: {
    nowMs?: number;
    forceTransient?: boolean;
    includePermanentOnce?: boolean;
    attemptedPermanentKeys?: ReadonlySet<string>;
    transientCooldownMs?: number;
    permanentCooldownMs?: number;
  }
): FailedSyncOp[] {
  if (failedOps.length === 0) return [];
  const nowMs = options?.nowMs ?? Date.now();
  const forceTransient = Boolean(options?.forceTransient);
  const includePermanentOnce = Boolean(options?.includePermanentOnce);
  const attemptedPermanentKeys = options?.attemptedPermanentKeys;
  const transientCooldownMs =
    options?.transientCooldownMs ?? AUTO_RECOVERY_TRANSIENT_COOLDOWN_MS;
  const permanentCooldownMs =
    options?.permanentCooldownMs ?? AUTO_RECOVERY_PERMANENT_COOLDOWN_MS;

  return failedOps.filter((op) => {
    const lastTs = op.lastAttemptAtMs ?? op.failedAtMs ?? 0;
    if (!op.permanent) {
      return forceTransient || nowMs - lastTs >= transientCooldownMs;
    }
    if (!includePermanentOnce) return false;
    if (attemptedPermanentKeys?.has(op.key)) return false;
    return nowMs - lastTs >= permanentCooldownMs || lastTs === 0 || forceTransient;
  });
}

export function computeSyncHealthState(params: {
  isOnline: boolean;
  isSyncing: boolean;
  quotaExceeded: boolean;
  pendingCount: number;
  failedOps: readonly FailedSyncOp[];
  lastSyncAtMs: number | null;
  lastError?: string | null;
}): SyncHealthState {
  const failedCount = params.failedOps.length;
  const latestFailedMsg =
    failedCount > 0 ? params.failedOps[failedCount - 1]?.errorMessage ?? null : null;
  const lastError = params.lastError ?? latestFailedMsg ?? null;

  let status: SyncHealthStatus = 'synced';
  if (params.isSyncing) {
    status = 'syncing';
  } else if (failedCount > 0) {
    status = 'failed';
  } else if (!params.isOnline) {
    status = 'offline';
  } else if (params.quotaExceeded) {
    status = 'quota_limited';
  } else if (params.pendingCount > 0) {
    status = 'pending';
  }

  return {
    status,
    pendingCount: params.pendingCount,
    failedCount,
    lastSyncAtMs: params.lastSyncAtMs,
    lastError,
    isSyncing: params.isSyncing,
  };
}
