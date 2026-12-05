import { isVersionBelowMinimum } from './appVersion';

export type RemoteAppStatus = 'ACTIVE' | 'MAINTENANCE' | 'DISABLED';

export interface StrictOnlineLeasePolicy {
  enabled: boolean;
  maxOfflineHours: number;
}

export interface RemoteControlDocument {
  status: RemoteAppStatus;
  message: string;
  minimumAppVersion?: string;
  latestAppVersion?: string;
  updatedAt: string;
  policyVersion: number;
  strictOnlineLease?: StrictOnlineLeasePolicy;
}

export type RemoteControlSource =
  | 'default_active'
  | 'authoritative_network'
  | 'persisted_offline';

export interface PersistedRemoteControlRecord {
  document: RemoteControlDocument;
  receivedAtMs: number;
}

export interface RemoteControlState {
  status: RemoteAppStatus;
  message: string;
  minimumAppVersion: string;
  latestAppVersion: string;
  updatedAt: string;
  policyVersion: number;
  source: RemoteControlSource;
  lastCheckedAtMs: number | null;
  lastSuccessAtMs: number | null;
  lastError: string | null;
  requiresVersionUpdate: boolean;
  strictOnlineLease: StrictOnlineLeasePolicy;
  leaseExpiredOffline: boolean;
}

export interface ControlMutationActor {
  role: 'student' | 'admin' | 'anonymous';
  hasServerVerifiedAdminAuth: boolean;
}

export interface ControlMutationAuthorizationResult {
  authorized: boolean;
  reason: string;
  recommendedChannel: 'github_actions_workflow_dispatch';
}

export const REMOTE_CONTROL_STORAGE_KEY = 'getcgl_remote_control_state_v1';
export const REMOTE_CONTROL_FILENAME = 'app-control.json';
export const REMOTE_CONTROL_FETCH_TIMEOUT_MS = 6000;
export const REMOTE_CONTROL_POLL_INTERVAL_MS = 5 * 60 * 1000; // Conservative 5-min online check
export const DEFAULT_CONTROL_REPO_OWNER = 'koshtI-JI';
export const DEFAULT_CONTROL_REPO_NAME = 'SSC-CGL';
export const DEFAULT_CONTROL_WORKFLOW_FILE = 'app-control.yml';

const VALID_STATUSES: readonly RemoteAppStatus[] = ['ACTIVE', 'MAINTENANCE', 'DISABLED'];
const MAX_MESSAGE_LEN = 400;
const MAX_VERSION_LEN = 40;

export function sanitizeControlText(raw: unknown, maxLen: number = MAX_MESSAGE_LEN): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function isValidIsoTimestamp(raw: unknown): raw is string {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) && parsed > 0;
}

/**
 * Strictly validates and normalizes a remote app-control.json payload.
 * Returns null on any malformed or untrusted structure so bad responses never corrupt state.
 */
export function parseRemoteControlDocument(raw: unknown): RemoteControlDocument | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const rawStatus = typeof obj.status === 'string' ? obj.status.trim().toUpperCase() : '';
  if (!VALID_STATUSES.includes(rawStatus as RemoteAppStatus)) {
    return null;
  }

  if (!isValidIsoTimestamp(obj.updatedAt)) {
    return null;
  }

  const policyVersion =
    typeof obj.policyVersion === 'number' &&
    Number.isInteger(obj.policyVersion) &&
    obj.policyVersion >= 1 &&
    obj.policyVersion <= 10000
      ? obj.policyVersion
      : null;
  if (policyVersion === null) {
    return null;
  }

  const message = sanitizeControlText(obj.message, MAX_MESSAGE_LEN);
  const minimumAppVersion = sanitizeControlText(obj.minimumAppVersion, MAX_VERSION_LEN);
  const latestAppVersion = sanitizeControlText(obj.latestAppVersion, MAX_VERSION_LEN);

  let strictOnlineLease: StrictOnlineLeasePolicy = {
    enabled: false,
    maxOfflineHours: 72,
  };
  if (obj.strictOnlineLease && typeof obj.strictOnlineLease === 'object') {
    const lease = obj.strictOnlineLease as Record<string, unknown>;
    const enabled = lease.enabled === true;
    const rawHours = Number(lease.maxOfflineHours);
    const maxOfflineHours =
      Number.isFinite(rawHours) && rawHours >= 1 && rawHours <= 720
        ? Math.round(rawHours)
        : 72;
    strictOnlineLease = { enabled, maxOfflineHours };
  }

  return {
    status: rawStatus as RemoteAppStatus,
    message:
      message ||
      (rawStatus === 'MAINTENANCE'
        ? 'Path to CGL is temporarily undergoing scheduled maintenance. Your locally saved study progress is safe.'
        : rawStatus === 'DISABLED'
          ? 'Path to CGL is currently offline by owner decision. Your locally saved study progress has not been deleted.'
          : ''),
    ...(minimumAppVersion ? { minimumAppVersion } : {}),
    ...(latestAppVersion ? { latestAppVersion } : {}),
    updatedAt: obj.updatedAt.trim(),
    policyVersion,
    strictOnlineLease,
  };
}

export function buildRemoteControlUrl(baseUrl: string = '/', nowMs: number = Date.now()): string {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const ts = Number.isFinite(nowMs) ? Math.floor(nowMs) : Date.now();
  return `${normalizedBase}${REMOTE_CONTROL_FILENAME}?t=${ts}`;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function loadPersistedRemoteControl(
  storage?: StorageLike | null
): PersistedRemoteControlRecord | null {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return null;
  try {
    const raw = target.getItem(REMOTE_CONTROL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedRemoteControlRecord>;
    const doc = parseRemoteControlDocument(parsed?.document);
    if (!doc) return null;
    const receivedAtMs =
      typeof parsed?.receivedAtMs === 'number' &&
      Number.isFinite(parsed.receivedAtMs) &&
      parsed.receivedAtMs > 0
        ? parsed.receivedAtMs
        : Date.now();
    return { document: doc, receivedAtMs };
  } catch {
    return null;
  }
}

export function savePersistedRemoteControl(
  record: PersistedRemoteControlRecord,
  storage?: StorageLike | null
): boolean {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!target) return false;
  try {
    target.setItem(REMOTE_CONTROL_STORAGE_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export function createInitialRemoteControlState(
  installedVersion: string,
  persisted: PersistedRemoteControlRecord | null,
  isOnline: boolean = true,
  nowMs: number = Date.now()
): RemoteControlState {
  if (!persisted) {
    return {
      status: 'ACTIVE',
      message: '',
      minimumAppVersion: '',
      latestAppVersion: installedVersion,
      updatedAt: '',
      policyVersion: 1,
      source: 'default_active',
      lastCheckedAtMs: null,
      lastSuccessAtMs: null,
      lastError: null,
      requiresVersionUpdate: false,
      strictOnlineLease: { enabled: false, maxOfflineHours: 72 },
      leaseExpiredOffline: false,
    };
  }

  const lease = persisted.document.strictOnlineLease ?? { enabled: false, maxOfflineHours: 72 };
  const leaseExpiredOffline =
    lease.enabled &&
    !isOnline &&
    nowMs - persisted.receivedAtMs > lease.maxOfflineHours * 60 * 60 * 1000;

  return {
    status: persisted.document.status,
    message: persisted.document.message,
    minimumAppVersion: persisted.document.minimumAppVersion ?? '',
    latestAppVersion: persisted.document.latestAppVersion ?? installedVersion,
    updatedAt: persisted.document.updatedAt,
    policyVersion: persisted.document.policyVersion,
    source: 'persisted_offline',
    lastCheckedAtMs: null,
    lastSuccessAtMs: persisted.receivedAtMs,
    lastError: null,
    requiresVersionUpdate: isVersionBelowMinimum(
      installedVersion,
      persisted.document.minimumAppVersion
    ),
    strictOnlineLease: lease,
    leaseExpiredOffline,
  };
}

/**
 * Pure state transition when an authoritative server response arrives.
 * Restores ACTIVE cleanly when server switches back to ACTIVE, or locks into
 * MAINTENANCE/DISABLED when server commands it.
 */
export function applyAuthoritativeRemoteControl(
  prev: RemoteControlState,
  doc: RemoteControlDocument,
  installedVersion: string,
  nowMs: number = Date.now()
): RemoteControlState {
  const lease = doc.strictOnlineLease ?? { enabled: false, maxOfflineHours: 72 };
  return {
    ...prev,
    status: doc.status,
    message: doc.message,
    minimumAppVersion: doc.minimumAppVersion ?? '',
    latestAppVersion: doc.latestAppVersion ?? prev.latestAppVersion ?? installedVersion,
    updatedAt: doc.updatedAt,
    policyVersion: doc.policyVersion,
    source: 'authoritative_network',
    lastCheckedAtMs: nowMs,
    lastSuccessAtMs: nowMs,
    lastError: null,
    requiresVersionUpdate: isVersionBelowMinimum(installedVersion, doc.minimumAppVersion),
    strictOnlineLease: lease,
    leaseExpiredOffline: false,
  };
}

/**
 * Pure state transition on network failure, timeout, HTTP error, or malformed response.
 * CRITICAL INVARIANT: Never silently restores ACTIVE if a prior MAINTENANCE or DISABLED
 * state was already received and persisted!
 */
export function applyFailedRemoteControlCheck(
  prev: RemoteControlState,
  errorMessage: string,
  isOnline: boolean,
  nowMs: number = Date.now()
): RemoteControlState {
  const lease = prev.strictOnlineLease;
  const leaseExpiredOffline =
    lease.enabled &&
    !isOnline &&
    prev.lastSuccessAtMs !== null &&
    nowMs - prev.lastSuccessAtMs > lease.maxOfflineHours * 60 * 60 * 1000;

  return {
    ...prev,
    source: prev.lastSuccessAtMs !== null ? 'persisted_offline' : prev.source,
    lastCheckedAtMs: nowMs,
    lastError: sanitizeControlText(errorMessage, 200) || 'Control endpoint unreachable',
    leaseExpiredOffline,
  };
}

/**
 * Determines whether normal student application functionality must be blocked.
 */
export function shouldBlockNormalAppUsage(state: RemoteControlState): boolean {
  if (state.status === 'MAINTENANCE' || state.status === 'DISABLED') {
    return true;
  }
  if (state.strictOnlineLease.enabled && state.leaseExpiredOffline) {
    return true;
  }
  return false;
}

/**
 * Enforces Feature B security rules:
 * - Students are ALWAYS rejected.
 * - Frontend-only Admin sessions without server-verified Firebase Auth claims are rejected
 *   from direct browser writes and directed to owner-authenticated GitHub Actions workflow_dispatch.
 */
export function evaluateControlWriteAuthorization(
  actor: ControlMutationActor
): ControlMutationAuthorizationResult {
  if (actor.role !== 'admin') {
    return {
      authorized: false,
      reason: 'Unauthorized: only the repository owner can modify remote application control state.',
      recommendedChannel: 'github_actions_workflow_dispatch',
    };
  }
  if (!actor.hasServerVerifiedAdminAuth) {
    return {
      authorized: false,
      reason:
        'Frontend Admin login is not a server-authoritative write credential. Publish remote status changes exclusively via the owner-authenticated GitHub Actions App Control workflow.',
      recommendedChannel: 'github_actions_workflow_dispatch',
    };
  }
  return {
    authorized: true,
    reason: 'Server-verified owner/admin authorization present.',
    recommendedChannel: 'github_actions_workflow_dispatch',
  };
}

export function validateControlWorkflowInputs(input: {
  status: string;
  message?: string;
  minimumAppVersion?: string;
  latestAppVersion?: string;
}): { ok: boolean; errors: string[]; payload?: RemoteControlDocument } {
  const errors: string[] = [];
  const normalizedStatus = input.status.trim().toUpperCase();
  if (!VALID_STATUSES.includes(normalizedStatus as RemoteAppStatus)) {
    errors.push('Status must be ACTIVE, MAINTENANCE, or DISABLED.');
  }

  const cleanMessage = sanitizeControlText(input.message ?? '', MAX_MESSAGE_LEN);
  if ((normalizedStatus === 'MAINTENANCE' || normalizedStatus === 'DISABLED') && !cleanMessage) {
    errors.push('Provide a clear user-facing message for MAINTENANCE or DISABLED mode.');
  }

  const cleanMin = sanitizeControlText(input.minimumAppVersion ?? '', MAX_VERSION_LEN);
  if (cleanMin && !/^v?\d+\.\d+(?:\.\d+)?(?:-[A-Za-z0-9._-]+)?$/.test(cleanMin)) {
    errors.push('Minimum version must be a valid semver string (e.g. 2.4.0).');
  }

  const cleanLatest = sanitizeControlText(input.latestAppVersion ?? '', MAX_VERSION_LEN);
  if (cleanLatest && !/^v?\d+\.\d+(?:\.\d+)?(?:-[A-Za-z0-9._-]+)?$/.test(cleanLatest)) {
    errors.push('Latest version must be a valid semver string (e.g. 2.4.0).');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: [],
    payload: {
      status: normalizedStatus as RemoteAppStatus,
      message: cleanMessage,
      ...(cleanMin ? { minimumAppVersion: cleanMin } : {}),
      ...(cleanLatest ? { latestAppVersion: cleanLatest } : {}),
      updatedAt: new Date().toISOString(),
      policyVersion: 1,
      strictOnlineLease: {
        enabled: false,
        maxOfflineHours: 72,
      },
    },
  };
}

export function buildControlWorkflowUrl(
  owner: string = DEFAULT_CONTROL_REPO_OWNER,
  repo: string = DEFAULT_CONTROL_REPO_NAME,
  workflowFile: string = DEFAULT_CONTROL_WORKFLOW_FILE
): string {
  return `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/actions/workflows/${encodeURIComponent(workflowFile)}`;
}

/**
 * Fetches app-control.json strictly from network with cache busting and bounded timeout.
 */
export async function fetchRemoteControlDocument(options: {
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  nowMs?: number;
}): Promise<{ ok: true; document: RemoteControlDocument } | { ok: false; error: string }> {
  const fetcher = options.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : null);
  if (!fetcher) {
    return { ok: false, error: 'Fetch API unavailable in this environment.' };
  }

  const url = buildRemoteControlUrl(options.baseUrl ?? '/', options.nowMs ?? Date.now());
  const timeoutMs = options.timeoutMs ?? REMOTE_CONTROL_FETCH_TIMEOUT_MS;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const response = await fetcher(url, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
      ...(controller ? { signal: controller.signal } : {}),
    });

    if (!response.ok) {
      return { ok: false, error: `Control endpoint returned HTTP ${response.status}` };
    }

    const rawJson: unknown = await response.json();
    const parsed = parseRemoteControlDocument(rawJson);
    if (!parsed) {
      return { ok: false, error: 'Malformed remote control document rejected.' };
    }

    return { ok: true, document: parsed };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, error: `Control status request timed out after ${timeoutMs}ms.` };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error fetching control document.',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
