import {
  mergeStudentSyllabusProgress,
  type NotesCollectionDoc,
  type RepositoryBackendKind,
  type RepositoryReadResult,
  type RepositoryWriteResult,
  type RepoSyncStatus,
  type StudentSyllabusProgressDoc,
} from './repositorySchemas';
import {
  DEFAULT_SYLLABUS_CATALOG,
  mergeMissingSyllabusDefaults,
  type SyllabusCatalog,
  type SyllabusNoteDoc,
} from '../utils/syllabusTaxonomy';
import type { MicroTopicProgressRecord } from '../utils/microTopicFilter';

const GATEWAY_SESSION_TOKEN_KEY = 'getcgl_repo_gateway_session_v1';
const LOCAL_REPO_CACHE_PREFIX = 'getcgl_repo_cache_v1_';
const LOCAL_PENDING_WRITES_KEY = 'getcgl_repo_pending_writes_v1';

export interface PendingRepoWrite {
  idempotencyKey: string;
  path: string;
  data: unknown;
  expectedSha: string | null;
  queuedAtMs: number;
  retries: number;
  lastError?: string;
}

export interface RepositorySyncSnapshot {
  status: RepoSyncStatus;
  storageBackend: RepositoryBackendKind;
  pendingCount: number;
  lastSyncedAtMs: number | null;
  lastError: string | null;
}

export interface RepositoryDataAdapter {
  readJson<T>(repoPath: string): Promise<RepositoryReadResult<T>>;
  writeJson<T>(
    repoPath: string,
    data: T,
    options?: { expectedSha?: string | null; idempotencyKey?: string; commitMessage?: string }
  ): Promise<RepositoryWriteResult<T>>;
}

function getGatewayBaseUrl(): string {
  const envBase =
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string | undefined> }).env
        ?.VITE_GATEWAY_BASE_URL) ||
    '';
  return envBase.replace(/\/+$/, '');
}

export function getStoredGatewaySessionToken(): string | null {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    return sessionStorage.getItem(GATEWAY_SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredGatewaySessionToken(token: string | null): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    if (token) {
      sessionStorage.setItem(GATEWAY_SESSION_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(GATEWAY_SESSION_TOKEN_KEY);
    }
  } catch {
    // ignore
  }
}

export function createIdempotencyKey(prefix: string): string {
  const rand =
    typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

/**
 * Local-first storage adapter (LocalStorage + deterministic fallback).
 * Explicitly reports `storageBackend: 'local_only'` and `syncStatus: 'local_only'`.
 * NEVER claims a local save was synced to GitHub.
 */
export class LocalIndexedDbAdapter implements RepositoryDataAdapter {
  async readJson<T>(repoPath: string): Promise<RepositoryReadResult<T>> {
    if (typeof localStorage === 'undefined') {
      return { exists: false, path: repoPath, sha: null, data: null, storageBackend: 'local_only' };
    }
    try {
      const raw = localStorage.getItem(`${LOCAL_REPO_CACHE_PREFIX}${repoPath}`);
      if (!raw) {
        return { exists: false, path: repoPath, sha: null, data: null, storageBackend: 'local_only' };
      }
      const parsed = JSON.parse(raw) as { sha?: string | null; data?: T; updatedAtMs?: number };
      return {
        exists: true,
        path: repoPath,
        sha: parsed.sha ?? null,
        data: (parsed.data ?? null) as T | null,
        storageBackend: 'local_only',
        updatedAtMs: parsed.updatedAtMs,
      };
    } catch {
      return { exists: false, path: repoPath, sha: null, data: null, storageBackend: 'local_only' };
    }
  }

  async writeJson<T>(
    repoPath: string,
    data: T,
    options?: { expectedSha?: string | null }
  ): Promise<RepositoryWriteResult<T>> {
    if (typeof localStorage !== 'undefined') {
      try {
        const now = Date.now();
        localStorage.setItem(
          `${LOCAL_REPO_CACHE_PREFIX}${repoPath}`,
          JSON.stringify({
            sha: options?.expectedSha ?? null,
            data,
            updatedAtMs: now,
            cachedAtMs: now,
          })
        );
      } catch {
        // ignore quota errors
      }
    }
    return {
      ok: true,
      path: repoPath,
      sha: options?.expectedSha ?? null,
      data,
      storageBackend: 'local_only',
      syncStatus: 'local_only',
    };
  }
}

/**
 * Secure Gateway Repository Adapter:
 * Communicates ONLY with the server-side gateway (`/api/repo/*`) using a short-lived signed session token.
 * Holds ZERO GitHub Personal Access Tokens or secrets in frontend code or storage.
 */
export class GitHubRepositoryAdapter implements RepositoryDataAdapter {
  private readonly baseUrl: string;
  private readonly getToken: () => string | null;

  constructor(options?: { baseUrl?: string; getToken?: () => string | null }) {
    this.baseUrl = (options?.baseUrl ?? getGatewayBaseUrl()).replace(/\/+$/, '');
    this.getToken = options?.getToken ?? getStoredGatewaySessionToken;
  }

  private buildHeaders(extra?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...extra,
    };
    const token = this.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  async readJson<T>(repoPath: string): Promise<RepositoryReadResult<T>> {
    const res = await fetch(
      `${this.baseUrl}/api/repo/doc?path=${encodeURIComponent(repoPath)}`,
      {
        method: 'GET',
        headers: this.buildHeaders(),
      }
    );
    if (res.status === 404) {
      return {
        exists: false,
        path: repoPath,
        sha: null,
        data: null,
        storageBackend: 'local_gateway_fs',
      };
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      throw new Error(body.error || `Gateway read failed (${res.status})`);
    }
    const json = (await res.json()) as RepositoryReadResult<T>;
    return json;
  }

  async writeJson<T>(
    repoPath: string,
    data: T,
    options?: { expectedSha?: string | null; idempotencyKey?: string; commitMessage?: string }
  ): Promise<RepositoryWriteResult<T>> {
    const idempotencyKey = options?.idempotencyKey || createIdempotencyKey('repo');
    const res = await fetch(`${this.baseUrl}/api/repo/doc`, {
      method: 'PUT',
      headers: this.buildHeaders({ 'X-Idempotency-Key': idempotencyKey }),
      body: JSON.stringify({
        path: repoPath,
        data,
        expectedSha: options?.expectedSha ?? null,
        commitMessage: options?.commitMessage,
      }),
    });
    const body = (await res.json().catch(() => ({}))) as Partial<RepositoryWriteResult<T>> & {
      error?: string;
      remoteSha?: string;
      remoteData?: unknown;
    };

    if (res.status === 409) {
      return {
        ok: false,
        path: repoPath,
        sha: body.remoteSha ?? null,
        data,
        storageBackend: body.storageBackend ?? 'local_gateway_fs',
        syncStatus: 'conflict',
        conflict: {
          remoteSha: body.remoteSha ?? '',
          remoteData: body.remoteData,
          message: body.error || 'Repository SHA conflict detected.',
        },
        error: body.error || 'Repository SHA conflict detected.',
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        path: repoPath,
        sha: options?.expectedSha ?? null,
        data,
        storageBackend: body.storageBackend ?? 'local_only',
        syncStatus: 'sync_failed',
        error: body.error || `Gateway write failed (${res.status})`,
      };
    }

    const backend: RepositoryBackendKind = body.storageBackend ?? 'local_gateway_fs';
    return {
      ok: true,
      path: repoPath,
      sha: body.sha ?? null,
      data,
      storageBackend: backend,
      syncStatus: backend === 'github_private_repo' ? 'synced_github' : 'synced_local_gateway',
    };
  }
}

export class RepositoryAuthService {
  private readonly baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl = (baseUrl ?? getGatewayBaseUrl()).replace(/\/+$/, '');
  }

  /**
   * Authenticates an authorized student or admin with the secure server gateway
   * to receive a short-lived signed session token (used for /api/repo/* and /api/groups/*).
   */
  async authenticateWithGateway(params: {
    role: 'admin' | 'student';
    uid: string;
    loginId: string;
    displayName: string;
    password?: string;
    firebaseIdToken?: string;
  }): Promise<{ ok: boolean; token?: string; storageBackend?: RepositoryBackendKind; error?: string }> {
    try {
      const res = await fetch(`${this.baseUrl}/api/auth/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        storageBackend?: RepositoryBackendKind;
        error?: string;
      };
      if (!res.ok || !json.token) {
        return { ok: false, error: json.error || `Gateway auth failed (${res.status})` };
      }
      setStoredGatewaySessionToken(json.token);
      return { ok: true, token: json.token, storageBackend: json.storageBackend };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gateway unreachable (working locally).',
      };
    }
  }

  async refreshGatewaySession(): Promise<{
    ok: boolean;
    token?: string;
    storageBackend?: RepositoryBackendKind;
    error?: string;
  }> {
    const existingToken = getStoredGatewaySessionToken();
    if (!existingToken) {
      return { ok: false, error: 'No active gateway token to refresh.' };
    }
    try {
      const res = await fetch(`${this.baseUrl}/api/auth/refresh`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${existingToken}` },
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        storageBackend?: RepositoryBackendKind;
        error?: string;
      };
      if (!res.ok || !json.token) {
        if (res.status === 401 || res.status === 403) {
          setStoredGatewaySessionToken(null);
        }
        return { ok: false, error: json.error || `Gateway session refresh failed (${res.status})` };
      }
      setStoredGatewaySessionToken(json.token);
      return { ok: true, token: json.token, storageBackend: json.storageBackend };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gateway unreachable during refresh.',
      };
    }
  }

  async revokeGatewaySession(): Promise<void> {
    const token = getStoredGatewaySessionToken();
    setStoredGatewaySessionToken(null);
    if (!token) return;
    try {
      await fetch(`${this.baseUrl}/api/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // ignore offline logout
    }
  }

  /**
   * Revokes ALL active server gateway tokens and WebSockets for a specific user UID
   * immediately upon password reset, Login ID replacement, or account removal.
   */
  async revokeUserGatewaySessions(targetUid: string): Promise<{ ok: boolean; closedSockets?: number }> {
    const token = getStoredGatewaySessionToken();
    if (!token || !targetUid.trim()) return { ok: false };
    try {
      const res = await fetch(`${this.baseUrl}/api/auth/revoke-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ uid: targetUid.trim() }),
      });
      if (!res.ok) return { ok: false };
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; closedSockets?: number };
      return { ok: Boolean(json.ok), closedSockets: json.closedSockets ?? 0 };
    } catch {
      return { ok: false };
    }
  }

  /**
   * Triggers authoritative server-side hard cleanup of expired/cancelled temporary group rooms
   * and expired revoked session tokens.
   */
  async triggerServerHardCleanup(): Promise<{
    ok: boolean;
    purgedRoomCount: number;
    preservedRooms: number;
    prunedRevokedTokens: number;
    error?: string;
  }> {
    const token = getStoredGatewaySessionToken();
    if (!token) {
      return {
        ok: false,
        purgedRoomCount: 0,
        preservedRooms: 0,
        prunedRevokedTokens: 0,
        error: 'Gateway admin session token unavailable.',
      };
    }
    try {
      const res = await fetch(`${this.baseUrl}/api/groups/cleanup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        purgedRoomCount?: number;
        preservedRooms?: number;
        prunedRevokedTokens?: number;
        error?: string;
      };
      if (!res.ok) {
        return {
          ok: false,
          purgedRoomCount: 0,
          preservedRooms: 0,
          prunedRevokedTokens: 0,
          error: json.error || `Server cleanup failed (${res.status})`,
        };
      }
      return {
        ok: true,
        purgedRoomCount: json.purgedRoomCount ?? 0,
        preservedRooms: json.preservedRooms ?? 0,
        prunedRevokedTokens: json.prunedRevokedTokens ?? 0,
      };
    } catch (err) {
      return {
        ok: false,
        purgedRoomCount: 0,
        preservedRooms: 0,
        prunedRevokedTokens: 0,
        error: err instanceof Error ? err.message : 'Server cleanup unreachable.',
      };
    }
  }
}

type SyncListener = (snapshot: RepositorySyncSnapshot) => void;

export class RepositorySyncService {
  private readonly local = new LocalIndexedDbAdapter();
  private readonly remote = new GitHubRepositoryAdapter();
  private readonly listeners = new Set<SyncListener>();
  private snapshot: RepositorySyncSnapshot = {
    status: 'local_only',
    storageBackend: 'local_only',
    pendingCount: 0,
    lastSyncedAtMs: null,
    lastError: null,
  };

  constructor() {
    this.snapshot.pendingCount = this.readPendingQueue().length;
  }

  subscribe(listener: SyncListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): RepositorySyncSnapshot {
    return this.snapshot;
  }

  private emit(partial: Partial<RepositorySyncSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...partial };
    for (const l of this.listeners) l(this.snapshot);
  }

  private readPendingQueue(): PendingRepoWrite[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(LOCAL_PENDING_WRITES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as PendingRepoWrite[]) : [];
    } catch {
      return [];
    }
  }

  private savePendingQueue(queue: PendingRepoWrite[]): void {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(LOCAL_PENDING_WRITES_KEY, JSON.stringify(queue));
      } catch {
        // ignore
      }
    }
    this.emit({ pendingCount: queue.length });
  }

  private enqueuePending(item: PendingRepoWrite): void {
    const queue = this.readPendingQueue().filter((q) => q.path !== item.path);
    queue.push(item);
    this.savePendingQueue(queue);
  }

  async readWithFallback<T>(repoPath: string): Promise<RepositoryReadResult<T>> {
    try {
      if (getStoredGatewaySessionToken()) {
        const remoteRes = await this.remote.readJson<T>(repoPath);
        if (remoteRes.exists && remoteRes.data !== null) {
          await this.local.writeJson(repoPath, remoteRes.data, { expectedSha: remoteRes.sha });
          this.emit({
            storageBackend: remoteRes.storageBackend,
            status:
              remoteRes.storageBackend === 'github_private_repo'
                ? 'synced_github'
                : 'synced_local_gateway',
            lastError: null,
          });
          return remoteRes;
        }
      }
    } catch (err) {
      this.emit({
        lastError: err instanceof Error ? err.message : 'Repository read fallback to local cache',
      });
    }
    return this.local.readJson<T>(repoPath);
  }

  async saveLocalFirstThenSync<T>(
    repoPath: string,
    data: T,
    options?: { commitMessage?: string; mergeOnConflict?: (local: T, remote: T) => T }
  ): Promise<RepositoryWriteResult<T>> {
    const cached = await this.local.readJson<T>(repoPath);
    const expectedSha = cached.sha;
    await this.local.writeJson(repoPath, data, { expectedSha });

    const idempotencyKey = createIdempotencyKey('sync');
    if (!getStoredGatewaySessionToken()) {
      this.enqueuePending({
        idempotencyKey,
        path: repoPath,
        data,
        expectedSha,
        queuedAtMs: Date.now(),
        retries: 0,
      });
      this.emit({ status: 'pending_sync', storageBackend: 'local_only' });
      return {
        ok: true,
        path: repoPath,
        sha: expectedSha,
        data,
        storageBackend: 'local_only',
        syncStatus: 'pending_sync',
      };
    }

    try {
      const writeRes = await this.remote.writeJson(repoPath, data, {
        expectedSha,
        idempotencyKey,
        commitMessage: options?.commitMessage,
      });

      if (writeRes.syncStatus === 'conflict' && writeRes.conflict && options?.mergeOnConflict) {
        const merged = options.mergeOnConflict(data, writeRes.conflict.remoteData as T);
        const retryRes = await this.remote.writeJson(repoPath, merged, {
          expectedSha: writeRes.conflict.remoteSha,
          idempotencyKey: createIdempotencyKey('merge'),
          commitMessage: options.commitMessage,
        });
        if (retryRes.ok) {
          await this.local.writeJson(repoPath, merged, { expectedSha: retryRes.sha });
          this.savePendingQueue(this.readPendingQueue().filter((q) => q.path !== repoPath));
          this.emit({
            status: retryRes.syncStatus,
            storageBackend: retryRes.storageBackend,
            lastSyncedAtMs: Date.now(),
            lastError: null,
          });
          return retryRes;
        }
      }

      if (writeRes.ok) {
        await this.local.writeJson(repoPath, data, { expectedSha: writeRes.sha });
        this.savePendingQueue(this.readPendingQueue().filter((q) => q.path !== repoPath));
        this.emit({
          status: writeRes.syncStatus,
          storageBackend: writeRes.storageBackend,
          lastSyncedAtMs: Date.now(),
          lastError: null,
        });
        return writeRes;
      }

      this.enqueuePending({
        idempotencyKey,
        path: repoPath,
        data,
        expectedSha,
        queuedAtMs: Date.now(),
        retries: 1,
        lastError: writeRes.error,
      });
      this.emit({
        status: writeRes.syncStatus,
        lastError: writeRes.error ?? 'Repository sync deferred',
      });
      return writeRes;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error during repository sync';
      this.enqueuePending({
        idempotencyKey,
        path: repoPath,
        data,
        expectedSha,
        queuedAtMs: Date.now(),
        retries: 1,
        lastError: msg,
      });
      this.emit({ status: 'sync_failed', lastError: msg });
      return {
        ok: false,
        path: repoPath,
        sha: expectedSha,
        data,
        storageBackend: 'local_only',
        syncStatus: 'sync_failed',
        error: msg,
      };
    }
  }

  async flushPendingWrites(): Promise<{ flushed: number; remaining: number }> {
    const queue = this.readPendingQueue();
    if (queue.length === 0 || !getStoredGatewaySessionToken()) {
      return { flushed: 0, remaining: queue.length };
    }
    let flushed = 0;
    const stillPending: PendingRepoWrite[] = [];
    for (const item of queue) {
      try {
        const res = await this.remote.writeJson(item.path, item.data, {
          expectedSha: item.expectedSha,
          idempotencyKey: item.idempotencyKey,
        });
        if (res.ok) {
          await this.local.writeJson(item.path, item.data, { expectedSha: res.sha });
          flushed += 1;
        } else {
          stillPending.push({ ...item, retries: item.retries + 1, lastError: res.error });
        }
      } catch (err) {
        stillPending.push({
          ...item,
          retries: item.retries + 1,
          lastError: err instanceof Error ? err.message : 'Retry failed',
        });
      }
    }
    this.savePendingQueue(stillPending);
    if (stillPending.length === 0 && flushed > 0) {
      this.emit({ lastSyncedAtMs: Date.now(), lastError: null });
    }
    return { flushed, remaining: stillPending.length };
  }

  // ---- High-level Canonical Domain Helpers ----

  async loadSyllabusCatalog(): Promise<SyllabusCatalog> {
    const res = await this.readWithFallback<SyllabusCatalog>('private-data/v1/syllabus/catalog.json');
    if (res.exists && res.data && Array.isArray(res.data.subjects) && res.data.subjects.length > 0) {
      return mergeMissingSyllabusDefaults(res.data);
    }
    return DEFAULT_SYLLABUS_CATALOG;
  }

  async saveSyllabusCatalog(catalog: SyllabusCatalog): Promise<RepositoryWriteResult<SyllabusCatalog>> {
    return this.saveLocalFirstThenSync('private-data/v1/syllabus/catalog.json', catalog, {
      commitMessage: 'chore(syllabus): update canonical syllabus taxonomy',
    });
  }

  async loadSyllabusNotes(): Promise<SyllabusNoteDoc[]> {
    const res = await this.readWithFallback<NotesCollectionDoc>(
      'private-data/v1/syllabus/notes/index.json'
    );
    return res.exists && res.data && Array.isArray(res.data.notes) ? res.data.notes : [];
  }

  async saveSyllabusNotes(notes: SyllabusNoteDoc[]): Promise<RepositoryWriteResult<NotesCollectionDoc>> {
    const payload: NotesCollectionDoc = {
      schemaVersion: 1,
      notes,
      updatedAtMs: Date.now(),
    };
    return this.saveLocalFirstThenSync('private-data/v1/syllabus/notes/index.json', payload, {
      commitMessage: 'chore(syllabus): update chapter study notes',
    });
  }

  async loadStudentSyllabusProgress(uid: string): Promise<Record<string, MicroTopicProgressRecord>> {
    const path = `private-data/v1/students/${uid}/syllabus-progress.json`;
    const localRes = await this.local.readJson<StudentSyllabusProgressDoc>(path);
    try {
      if (getStoredGatewaySessionToken()) {
        const remoteRes = await this.remote.readJson<StudentSyllabusProgressDoc>(path);
        if (remoteRes.exists && remoteRes.data) {
          const merged =
            localRes.exists && localRes.data
              ? mergeStudentSyllabusProgress(localRes.data, remoteRes.data)
              : remoteRes.data;
          await this.local.writeJson(path, merged, { expectedSha: remoteRes.sha });
          return merged.topics;
        }
      }
    } catch {
      // fall through to local
    }
    return localRes.exists && localRes.data ? localRes.data.topics : {};
  }

  async saveStudentSyllabusProgress(
    uid: string,
    topics: Record<string, MicroTopicProgressRecord>
  ): Promise<RepositoryWriteResult<StudentSyllabusProgressDoc>> {
    const path = `private-data/v1/students/${uid}/syllabus-progress.json`;
    const payload: StudentSyllabusProgressDoc = {
      schemaVersion: 1,
      uid,
      topics,
      updatedAtMs: Date.now(),
    };
    return this.saveLocalFirstThenSync(path, payload, {
      commitMessage: `chore(student): update syllabus progress for ${uid}`,
      mergeOnConflict: mergeStudentSyllabusProgress,
    });
  }

  /**
   * Synchronizes hashed Admin gateway credentials to `private-data/v1/auth/admin.json`
   * on the server gateway (remote-only; never caches password hashes in localStorage).
   */
  async syncGatewayAdminAuthRecord(adminId: string, passwordHash: string): Promise<void> {
    if (!getStoredGatewaySessionToken() || !adminId.trim() || !passwordHash.trim()) return;
    const authPath = 'private-data/v1/auth/admin.json';
    try {
      const existing = await this.remote.readJson<{ adminId: string; passwordHash: string }>(authPath).catch(() => null);
      await this.remote.writeJson(
        authPath,
        {
          adminId: adminId.trim().toLowerCase(),
          passwordHash,
          updatedAtMs: Date.now(),
        },
        {
          expectedSha: existing?.sha ?? null,
          commitMessage: 'chore(auth): sync admin credential hash to gateway',
        }
      );
    } catch {
      // Gateway may be offline or read-only in static demo builds
    }
  }

  /**
   * Synchronizes hashed VIP student roster to `private-data/v1/auth/invites.json`
   * on the server gateway (remote-only; never stores plaintext passwords or local cache).
   */
  async syncGatewayStudentAuthRoster(
    invites: Array<{ id: string; loginId: string; passwordHash: string; active: boolean }>
  ): Promise<void> {
    if (!getStoredGatewaySessionToken()) return;
    const authPath = 'private-data/v1/auth/invites.json';
    const inviteMap: Record<
      string,
      { id: string; loginId: string; passwordHash: string; active: boolean }
    > = {};
    for (const inv of invites) {
      if (!inv.id || !inv.loginId || !inv.passwordHash) continue;
      inviteMap[inv.id] = {
        id: inv.id,
        loginId: inv.loginId.trim().toLowerCase(),
        passwordHash: inv.passwordHash,
        active: inv.active !== false,
      };
    }
    try {
      const existing = await this.remote.readJson<unknown>(authPath).catch(() => null);
      await this.remote.writeJson(
        authPath,
        {
          invites: inviteMap,
          updatedAtMs: Date.now(),
        },
        {
          expectedSha: existing?.sha ?? null,
          commitMessage: 'chore(auth): sync student credential roster to gateway',
        }
      );
    } catch {
      // Gateway may be offline or read-only in static demo builds
    }
  }
}

export const repositoryAuthService = new RepositoryAuthService();
export const repositorySyncService = new RepositorySyncService();
