import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  validateRepositoryDataPath,
  validateRepositoryJsonPayload,
  type RepositoryActor,
  type RepositoryBackendKind,
  type RepositoryReadResult,
} from '../src/storage/repositorySchemas';
import { verifyPasswordHash } from '../src/utils/passwordHash';
import { resolveAuthenticatedAppIdentity } from '../src/utils/authIdentityMapper';
import { loginIdToKey } from '../src/utils/examEngine';

interface StoredAdminAuthRecord {
  adminId: string;
  passwordHash: string;
}

interface StoredStudentInviteAuthRecord {
  id: string;
  loginId: string;
  passwordHash: string;
  active: boolean;
}

interface FirebaseClientConfigFile {
  projectId?: string;
  apiKey?: string;
  firestoreDatabaseId?: string;
}

export interface SignedSessionPayload extends RepositoryActor {
  jti: string;
  iat: number;
  exp: number;
}

interface IdempotencyEntry {
  statusCode: number;
  body: unknown;
  expiresAtMs: number;
}

interface LoginRateLimitBucket {
  count: number;
  resetAtMs: number;
}

interface AuthLockoutBucket {
  failures: number;
  lockedUntilMs: number;
  updatedAtMs: number;
}

const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 15;
const LOCKOUT_THRESHOLD = 5;
const LOCKOUT_MAX_MS = 15 * 60 * 1000;

export class GithubGatewayStore {
  private readonly githubToken: string | null;
  private readonly githubOwner: string | null;
  private readonly githubRepo: string | null;
  private readonly githubBranch: string;
  private readonly localRootDir: string;
  private readonly sessionSecret: string;
  private readonly revokedJtis = new Map<string, number>();
  private readonly revokedBeforeByUid = new Map<string, number>();
  private readonly idempotencyCache = new Map<string, IdempotencyEntry>();
  private readonly loginRateLimits = new Map<string, LoginRateLimitBucket>();
  private readonly authLockouts = new Map<string, AuthLockoutBucket>();
  private readonly enableFirestoreAuthFallback: boolean;
  private cachedFirebaseConfig: FirebaseClientConfigFile | null | undefined;

  constructor(options?: {
    githubToken?: string | null;
    githubOwner?: string | null;
    githubRepo?: string | null;
    githubBranch?: string;
    localRootDir?: string;
    sessionSecret?: string;
    enableFirestoreAuthFallback?: boolean;
  }) {
    this.githubToken = (options?.githubToken ?? process.env.GITHUB_STORAGE_TOKEN ?? '').trim() || null;
    this.githubOwner = (options?.githubOwner ?? process.env.GITHUB_STORAGE_OWNER ?? '').trim() || null;
    this.githubRepo = (options?.githubRepo ?? process.env.GITHUB_STORAGE_REPO ?? '').trim() || null;
    this.githubBranch = (options?.githubBranch ?? process.env.GITHUB_STORAGE_BRANCH ?? 'main').trim() || 'main';
    this.localRootDir =
      options?.localRootDir ??
      path.resolve(process.cwd(), '.private-data-local');
    const envSecret = (options?.sessionSecret ?? process.env.GATEWAY_SESSION_SECRET ?? '').trim();
    this.sessionSecret = envSecret || this.resolveOrPersistLocalSessionSecret(!options?.localRootDir);
    this.enableFirestoreAuthFallback =
      options?.enableFirestoreAuthFallback ?? !options?.localRootDir;
  }

  private resolveOrPersistLocalSessionSecret(allowDiskPersistence: boolean): string {
    if (allowDiskPersistence) {
      const secretFile = path.join(this.localRootDir, '.gateway-session-secret');
      try {
        if (fs.existsSync(secretFile)) {
          const existing = fs.readFileSync(secretFile, 'utf8').trim();
          if (existing.length >= 32) return existing;
        }
        const generated = crypto.randomBytes(32).toString('hex');
        fs.mkdirSync(this.localRootDir, { recursive: true });
        fs.writeFileSync(secretFile, generated, { encoding: 'utf8', mode: 0o600 });
        return generated;
      } catch {
        // Fall through to ephemeral in-memory secret if filesystem is read-only
      }
    }
    return crypto.randomBytes(32).toString('hex');
  }

  getStorageBackendKind(): RepositoryBackendKind {
    return this.githubToken && this.githubOwner && this.githubRepo
      ? 'github_private_repo'
      : 'local_gateway_fs';
  }

  checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec?: number } {
    return this.checkEndpointRateLimit(key, RATE_LIMIT_MAX_ATTEMPTS, RATE_LIMIT_WINDOW_MS);
  }

  checkEndpointRateLimit(
    key: string,
    maxRequests: number,
    windowMs: number
  ): { allowed: boolean; retryAfterSec?: number } {
    const now = Date.now();
    const bucket = this.loginRateLimits.get(key);
    if (!bucket || now > bucket.resetAtMs) {
      this.loginRateLimits.set(key, { count: 1, resetAtMs: now + windowMs });
      return { allowed: true };
    }
    if (bucket.count >= maxRequests) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((bucket.resetAtMs - now) / 1000)),
      };
    }
    bucket.count += 1;
    return { allowed: true };
  }

  checkAuthLockout(key: string): { allowed: boolean; retryAfterSec?: number } {
    const now = Date.now();
    const bucket = this.authLockouts.get(key);
    if (!bucket) return { allowed: true };
    if (bucket.lockedUntilMs > now) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((bucket.lockedUntilMs - now) / 1000)),
      };
    }
    return { allowed: true };
  }

  recordAuthFailure(key: string): { failures: number; lockedUntilMs: number } {
    const now = Date.now();
    const prev = this.authLockouts.get(key);
    const failures = (prev && now - prev.updatedAtMs < 30 * 60 * 1000 ? prev.failures : 0) + 1;
    let lockedUntilMs = 0;
    if (failures >= LOCKOUT_THRESHOLD) {
      const backoffSec = Math.min(
        LOCKOUT_MAX_MS / 1000,
        15 * Math.pow(2, Math.min(6, failures - LOCKOUT_THRESHOLD))
      );
      lockedUntilMs = now + backoffSec * 1000;
    }
    this.authLockouts.set(key, { failures, lockedUntilMs, updatedAtMs: now });
    return { failures, lockedUntilMs };
  }

  clearAuthFailures(key: string): void {
    this.authLockouts.delete(key);
  }

  verifySecretConstantTime(supplied: string | undefined | null, expected: string): boolean {
    if (typeof supplied !== 'string' || !expected) return false;
    const suppliedHash = crypto.createHash('sha256').update(supplied, 'utf8').digest();
    const expectedHash = crypto.createHash('sha256').update(expected, 'utf8').digest();
    return crypto.timingSafeEqual(suppliedHash, expectedHash);
  }

  signSessionToken(actor: RepositoryActor): string {
    const now = Date.now();
    const payload: SignedSessionPayload = {
      ...actor,
      jti: crypto.randomUUID(),
      iat: now,
      exp: now + SESSION_TTL_MS,
    };
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', this.sessionSecret)
      .update(encoded)
      .digest('base64url');
    return `${encoded}.${sig}`;
  }

  verifySessionToken(token: string | undefined | null): SignedSessionPayload | null {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', this.sessionSecret)
      .update(encoded)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    try {
      const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SignedSessionPayload;
      if (!payload || typeof payload.exp !== 'number' || Date.now() > payload.exp) {
        return null;
      }
      if (this.revokedJtis.has(payload.jti)) {
        return null;
      }
      const revokedBefore = this.revokedBeforeByUid.get(payload.uid);
      if (typeof revokedBefore === 'number' && payload.iat <= revokedBefore) {
        return null;
      }
      if (
        payload.role !== 'admin' &&
        payload.role !== 'student' &&
        payload.role !== 'guest'
      ) {
        return null;
      }
      if (payload.role === 'guest' && (!payload.scopedRoomId || typeof payload.scopedRoomId !== 'string')) {
        return null;
      }
      return payload;
    } catch {
      return null;
    }
  }

  refreshSessionToken(token: string | undefined | null): {
    token: string;
    actor: RepositoryActor;
  } | null {
    const verified = this.verifySessionToken(token);
    if (!verified || verified.role === 'guest') return null;
    const actor: RepositoryActor = {
      role: verified.role,
      uid: verified.uid,
      loginId: verified.loginId,
      displayName: verified.displayName,
    };
    return {
      token: this.signSessionToken(actor),
      actor,
    };
  }

  private readFirebaseConfig(): FirebaseClientConfigFile | null {
    if (this.cachedFirebaseConfig !== undefined) return this.cachedFirebaseConfig;
    try {
      const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
      if (!fs.existsSync(cfgPath)) {
        this.cachedFirebaseConfig = null;
        return null;
      }
      this.cachedFirebaseConfig = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as FirebaseClientConfigFile;
      return this.cachedFirebaseConfig;
    } catch {
      this.cachedFirebaseConfig = null;
      return null;
    }
  }

  private decodeFirestoreRestDoc(fields: Record<string, Record<string, unknown>> | undefined): Record<string, unknown> {
    if (!fields || typeof fields !== 'object') return {};
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(fields)) {
      if (!val || typeof val !== 'object') continue;
      if ('stringValue' in val) out[k] = val.stringValue;
      else if ('booleanValue' in val) out[k] = val.booleanValue;
      else if ('integerValue' in val) out[k] = Number(val.integerValue);
      else if ('doubleValue' in val) out[k] = Number(val.doubleValue);
    }
    return out;
  }

  private async fetchFirestoreDocRest(
    docPath: string,
    idToken?: string
  ): Promise<Record<string, unknown> | null> {
    const cfg = this.readFirebaseConfig();
    if (!cfg?.projectId) return null;
    const dbId = cfg.firestoreDatabaseId || '(default)';
    const cleanDoc = docPath
      .split('/')
      .filter(Boolean)
      .map(encodeURIComponent)
      .join('/');
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/${encodeURIComponent(dbId)}/documents/${cleanDoc}`;
    try {
      const headers: Record<string, string> = {};
      if (idToken) headers.Authorization = `Bearer ${idToken}`;
      const res = await fetch(url, { headers });
      if (!res.ok) return null;
      const json = (await res.json()) as { fields?: Record<string, Record<string, unknown>> };
      return this.decodeFirestoreRestDoc(json.fields);
    } catch {
      return null;
    }
  }

  private async verifyFirebaseIdTokenRest(idToken: string): Promise<{
    authUid: string;
    email?: string;
    emailVerified?: boolean;
  } | null> {
    const cfg = this.readFirebaseConfig();
    if (!cfg?.apiKey || !idToken.trim()) return null;
    try {
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cfg.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: idToken.trim() }),
        }
      );
      if (!res.ok) return null;
      const json = (await res.json()) as {
        users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
      };
      const user = json.users?.[0];
      if (!user?.localId) return null;
      return {
        authUid: user.localId,
        email: user.email,
        emailVerified: Boolean(user.emailVerified),
      };
    } catch {
      return null;
    }
  }

  async verifyGatewayCredentials(params: {
    role: 'admin' | 'student';
    uid: string;
    loginId: string;
    password?: string;
    firebaseIdToken?: string;
    configuredAdminSecret?: string;
    enforceStrictProdAuth?: boolean;
  }): Promise<{ ok: boolean; statusCode: number; error?: string }> {
    const systemActor: RepositoryActor = {
      uid: 'system_auth',
      loginId: 'system_auth',
      role: 'admin',
      displayName: 'System Auth',
    };

    if (params.firebaseIdToken && params.firebaseIdToken.trim()) {
      const fbUser = await this.verifyFirebaseIdTokenRest(params.firebaseIdToken);
      if (!fbUser) {
        return { ok: false, statusCode: 401, error: 'Invalid or expired Firebase ID token.' };
      }
      if (params.role === 'admin') {
        const adminGrant = await this.fetchFirestoreDocRest(
          `admins/${fbUser.authUid}`,
          params.firebaseIdToken
        );
        const resolved = resolveAuthenticatedAppIdentity({
          user: {
            authUid: fbUser.authUid,
            email: fbUser.email,
            emailVerified: fbUser.emailVerified,
          },
          expectedRole: 'admin',
          adminGrantDoc: adminGrant
            ? {
                authUid: fbUser.authUid,
                adminId: String(adminGrant.adminId || ''),
                active: adminGrant.active === true,
              }
            : null,
        });
        if (!resolved.ok) {
          return { ok: false, statusCode: 403, error: resolved.error || 'Admin grant missing.' };
        }
        return { ok: true, statusCode: 200 };
      }

      const idMap = await this.fetchFirestoreDocRest(
        `authIdentities/${fbUser.authUid}`,
        params.firebaseIdToken
      );
      const resolved = resolveAuthenticatedAppIdentity({
        user: {
          authUid: fbUser.authUid,
          email: fbUser.email,
          emailVerified: fbUser.emailVerified,
        },
        expectedRole: 'student',
        identityDoc: idMap
          ? {
              authUid: fbUser.authUid,
              appUid: String(idMap.appUid || ''),
              role: idMap.role === 'admin' ? 'admin' : 'student',
              active: idMap.active === true,
            }
          : null,
      });
      if (!resolved.ok || resolved.appUid !== params.uid) {
        return {
          ok: false,
          statusCode: 403,
          error: 'Firebase identity is not linked to this student UID.',
        };
      }
      return { ok: true, statusCode: 200 };
    }

    const password = typeof params.password === 'string' ? params.password : '';

    if (params.role === 'admin') {
      if (params.configuredAdminSecret) {
        if (this.verifySecretConstantTime(password, params.configuredAdminSecret)) {
          return { ok: true, statusCode: 200 };
        }
      }
      if (password) {
        const storedAdmin = await this.readDoc<StoredAdminAuthRecord>(
          'private-data/v1/auth/admin.json',
          systemActor
        );
        const localRec =
          storedAdmin.body && 'data' in storedAdmin.body ? storedAdmin.body.data : null;
        if (
          localRec?.adminId &&
          localRec.passwordHash &&
          localRec.adminId.trim().toLowerCase() === params.loginId.trim().toLowerCase() &&
          (await verifyPasswordHash('admin', password, localRec.passwordHash))
        ) {
          return { ok: true, statusCode: 200 };
        }
        if (this.enableFirestoreAuthFallback) {
          const remoteRec = await this.fetchFirestoreDocRest('settings/adminCredentials');
          if (
            remoteRec &&
            typeof remoteRec.adminId === 'string' &&
            typeof remoteRec.passwordHash === 'string' &&
            remoteRec.adminId.trim().toLowerCase() === params.loginId.trim().toLowerCase() &&
            (await verifyPasswordHash('admin', password, remoteRec.passwordHash))
          ) {
            return { ok: true, statusCode: 200 };
          }
        }
      }
      return {
        ok: false,
        statusCode: 403,
        error:
          params.enforceStrictProdAuth && !params.configuredAdminSecret && !password
            ? 'Admin gateway authentication is locked until ADMIN_GATEWAY_SECRET or verified admin credentials are provided.'
            : 'Invalid admin gateway credential.',
      };
    }

    // Student credential verification: never mint student gateway token without password or Firebase token
    if (!password) {
      return {
        ok: false,
        statusCode: 401,
        error: 'Student authentication requires a valid password or Firebase ID token.',
      };
    }

    const storedRoster = await this.readDoc<{ invites?: Record<string, StoredStudentInviteAuthRecord> }>(
      'private-data/v1/auth/invites.json',
      systemActor
    );
    const rosterInvites =
      storedRoster.body && 'data' in storedRoster.body
        ? storedRoster.body.data?.invites
        : undefined;
    const localInvite =
      rosterInvites?.[params.uid] ||
      Object.values(rosterInvites ?? {}).find(
        (inv: StoredStudentInviteAuthRecord) =>
          inv.loginId?.trim().toLowerCase() === params.loginId.trim().toLowerCase()
      );

    const isValidMatchedInvite = async (
      candidate: StoredStudentInviteAuthRecord | null
    ): Promise<boolean> =>
      Boolean(
        candidate &&
          candidate.active &&
          candidate.loginId.trim().toLowerCase() === params.loginId.trim().toLowerCase() &&
          (await verifyPasswordHash('vip', password, candidate.passwordHash))
      );

    if (await isValidMatchedInvite(localInvite ?? null)) {
      return { ok: true, statusCode: 200 };
    }

    if (this.enableFirestoreAuthFallback) {
      const candidateKeys = Array.from(new Set([params.uid, loginIdToKey(params.loginId)]));
      for (const docKey of candidateKeys) {
        if (!docKey || docKey === 'invalid_id') continue;
        const remoteInv = await this.fetchFirestoreDocRest(`vipInvites/${docKey}`);
        if (
          remoteInv &&
          typeof remoteInv.loginId === 'string' &&
          typeof remoteInv.passwordHash === 'string'
        ) {
          const remoteCandidate: StoredStudentInviteAuthRecord = {
            id: docKey,
            loginId: remoteInv.loginId,
            passwordHash: remoteInv.passwordHash,
            active: remoteInv.active !== false,
          };
          if (await isValidMatchedInvite(remoteCandidate)) {
            return { ok: true, statusCode: 200 };
          }
        }
      }
    }

    return {
      ok: false,
      statusCode: 401,
      error: 'Invalid or inactive student credentials.',
    };
  }

  revokeSessionToken(token: string | undefined | null): void {
    const verified = this.verifySessionToken(token);
    if (verified) {
      this.revokedJtis.set(verified.jti, verified.exp);
    }
    this.pruneExpiredTransientState();
  }

  /**
   * Immediately invalidates all active gateway session tokens issued for a given user UID
   * (enforced on password reset, Login ID replacement, or account removal).
   */
  revokeAllSessionsForUser(uid: string): { uid: string; revokedBeforeMs: number } {
    const cleanUid = uid.trim();
    const now = Date.now();
    if (cleanUid) {
      this.revokedBeforeByUid.set(cleanUid, now);
    }
    this.pruneExpiredTransientState(now);
    return { uid: cleanUid, revokedBeforeMs: now };
  }

  /**
   * Physically removes expired JTIs, idempotency entries, and rate-limit buckets from memory.
   */
  pruneExpiredTransientState(now = Date.now()): {
    prunedRevokedTokens: number;
    prunedIdempotencyEntries: number;
    prunedRateLimitBuckets: number;
  } {
    let prunedRevokedTokens = 0;
    for (const [jti, exp] of this.revokedJtis.entries()) {
      if (now > exp) {
        this.revokedJtis.delete(jti);
        prunedRevokedTokens += 1;
      }
    }
    let prunedIdempotencyEntries = 0;
    for (const [key, entry] of this.idempotencyCache.entries()) {
      if (now > entry.expiresAtMs) {
        this.idempotencyCache.delete(key);
        prunedIdempotencyEntries += 1;
      }
    }
    let prunedRateLimitBuckets = 0;
    for (const [key, bucket] of this.loginRateLimits.entries()) {
      if (now > bucket.resetAtMs) {
        this.loginRateLimits.delete(key);
        prunedRateLimitBuckets += 1;
      }
    }
    // Prune user-wide revocation watermarks older than SESSION_TTL_MS (any older tokens are already expired)
    for (const [uid, revokedAt] of this.revokedBeforeByUid.entries()) {
      if (now - revokedAt > SESSION_TTL_MS + 60_000) {
        this.revokedBeforeByUid.delete(uid);
      }
    }
    for (const [key, lockout] of this.authLockouts.entries()) {
      if (now - lockout.updatedAtMs > 30 * 60 * 1000 && now > lockout.lockedUntilMs) {
        this.authLockouts.delete(key);
      }
    }
    return { prunedRevokedTokens, prunedIdempotencyEntries, prunedRateLimitBuckets };
  }

  /**
   * Lists persisted JSON documents inside a safe local prefix (e.g. `private-data/v1/groups`).
   * Strictly bounded to `localRootDir` with path traversal protection.
   */
  listLocalDocsInPrefix<T>(prefix: string): T[] {
    const cleanPrefix = String(prefix || '').replace(/^\/+|\/+$/g, '');
    if (!cleanPrefix || cleanPrefix.includes('..')) return [];
    let dirPath: string;
    try {
      dirPath = this.resolveSafeLocalPath(cleanPrefix);
    } catch {
      return [];
    }
    if (!fs.existsSync(dirPath)) return [];
    const results: T[] = [];
    try {
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
        const absFile = this.resolveSafeLocalPath(`${cleanPrefix}/${entry.name}`);
        try {
          const raw = fs.readFileSync(absFile, 'utf8');
          results.push(JSON.parse(raw) as T);
        } catch {
          // Skip malformed JSON file
        }
      }
    } catch {
      return [];
    }
    return results;
  }

  getIdempotentResponse(key: string | undefined): IdempotencyEntry | null {
    if (!key) return null;
    const hit = this.idempotencyCache.get(key);
    if (!hit) return null;
    if (Date.now() > hit.expiresAtMs) {
      this.idempotencyCache.delete(key);
      return null;
    }
    return hit;
  }

  rememberIdempotentResponse(key: string | undefined, statusCode: number, body: unknown): void {
    if (!key) return;
    this.idempotencyCache.set(key, {
      statusCode,
      body,
      expiresAtMs: Date.now() + 10 * 60 * 1000,
    });
  }

  private computeLocalSha(contentUtf8: string): string {
    return crypto.createHash('sha1').update(`blob ${Buffer.byteLength(contentUtf8)}\0${contentUtf8}`).digest('hex');
  }

  private resolveSafeLocalPath(normalizedRepoPath: string): string {
    const abs = path.resolve(this.localRootDir, normalizedRepoPath);
    const rootWithSep = this.localRootDir.endsWith(path.sep)
      ? this.localRootDir
      : `${this.localRootDir}${path.sep}`;
    if (!abs.startsWith(rootWithSep)) {
      throw new Error('Path traversal outside local private-data root blocked.');
    }
    return abs;
  }

  async readDoc<T>(
    repoPath: string,
    actor: RepositoryActor
  ): Promise<{ statusCode: number; body: RepositoryReadResult<T> | { error: string } }> {
    const check = validateRepositoryDataPath(repoPath, actor, 'read');
    if (!check.ok || !check.normalizedPath) {
      return { statusCode: 403, body: { error: check.reason || 'Forbidden repository path.' } };
    }

    const backend = this.getStorageBackendKind();
    if (backend === 'github_private_repo') {
      return this.readFromGitHub<T>(check.normalizedPath);
    }
    return this.readFromLocalFs<T>(check.normalizedPath);
  }

  async writeDoc<T>(params: {
    repoPath: string;
    data: T;
    actor: RepositoryActor;
    expectedSha?: string | null;
    commitMessage?: string;
    idempotencyKey?: string;
    skipPathWriteGuardForSystem?: boolean;
  }): Promise<{
    statusCode: number;
    body: {
      ok?: boolean;
      path?: string;
      sha?: string | null;
      data?: T;
      storageBackend?: RepositoryBackendKind;
      remoteSha?: string | null;
      remoteData?: unknown;
      error?: string;
    };
  }> {
    const cached = this.getIdempotentResponse(params.idempotencyKey);
    if (cached) {
      return { statusCode: cached.statusCode, body: cached.body as never };
    }

    const effectiveActor: RepositoryActor = params.skipPathWriteGuardForSystem
      ? { ...params.actor, role: 'admin' }
      : params.actor;

    const pathCheck = validateRepositoryDataPath(params.repoPath, effectiveActor, 'write');
    if (!pathCheck.ok || !pathCheck.normalizedPath) {
      return { statusCode: 403, body: { error: pathCheck.reason || 'Forbidden repository write.' } };
    }

    const schemaCheck = validateRepositoryJsonPayload(pathCheck.normalizedPath, params.data);
    if (!schemaCheck.ok) {
      return { statusCode: 400, body: { error: schemaCheck.reason || 'Invalid payload schema.' } };
    }

    const backend = this.getStorageBackendKind();
    const result =
      backend === 'github_private_repo'
        ? await this.writeToGitHub(
            pathCheck.normalizedPath,
            params.data,
            params.expectedSha ?? null,
            params.commitMessage || `chore(data): update ${pathCheck.normalizedPath}`
          )
        : await this.writeToLocalFs(
            pathCheck.normalizedPath,
            params.data,
            params.expectedSha ?? null
          );

    if (result.statusCode >= 200 && result.statusCode < 300) {
      this.rememberIdempotentResponse(params.idempotencyKey, result.statusCode, result.body);
    }
    return result;
  }

  /**
   * Physically deletes an obsolete repository document (e.g. cancelled/expired temporary group room).
   */
  async deleteDoc(params: {
    repoPath: string;
    actor: RepositoryActor;
    commitMessage?: string;
    skipPathWriteGuardForSystem?: boolean;
  }): Promise<{ statusCode: number; deleted: boolean; error?: string }> {
    const effectiveActor: RepositoryActor = params.skipPathWriteGuardForSystem
      ? { ...params.actor, role: 'admin' }
      : params.actor;

    const pathCheck = validateRepositoryDataPath(params.repoPath, effectiveActor, 'write');
    if (!pathCheck.ok || !pathCheck.normalizedPath) {
      return { statusCode: 403, deleted: false, error: pathCheck.reason || 'Forbidden repository delete.' };
    }

    const backend = this.getStorageBackendKind();
    if (backend === 'github_private_repo') {
      const existing = await this.readFromGitHub(pathCheck.normalizedPath);
      if (existing.statusCode === 404) {
        return { statusCode: 200, deleted: true };
      }
      const sha = (existing.body as RepositoryReadResult<unknown>).sha;
      if (!sha) {
        return { statusCode: 500, deleted: false, error: 'Missing SHA for GitHub file deletion.' };
      }
      const url = `https://api.github.com/repos/${encodeURIComponent(this.githubOwner!)}/${encodeURIComponent(this.githubRepo!)}/contents/${pathCheck.normalizedPath.split('/').map(encodeURIComponent).join('/')}`;
      const res = await fetch(url, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${this.githubToken!}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'Content-Type': 'application/json',
          'User-Agent': 'path-to-cgl-gateway/2.5.0',
        },
        body: JSON.stringify({
          message: params.commitMessage || `chore(cleanup): delete obsolete ${pathCheck.normalizedPath}`,
          sha,
          branch: this.githubBranch,
        }),
      });
      if (!res.ok && res.status !== 404) {
        return { statusCode: res.status, deleted: false, error: `GitHub delete failed (${res.status}).` };
      }
      return { statusCode: 200, deleted: true };
    }

    const abs = this.resolveSafeLocalPath(pathCheck.normalizedPath);
    if (fs.existsSync(abs)) {
      fs.unlinkSync(abs);
    }
    return { statusCode: 200, deleted: true };
  }

  private async readFromLocalFs<T>(
    normalizedRepoPath: string
  ): Promise<{ statusCode: number; body: RepositoryReadResult<T> }> {
    const abs = this.resolveSafeLocalPath(normalizedRepoPath);
    if (!fs.existsSync(abs)) {
      return {
        statusCode: 404,
        body: {
          exists: false,
          path: normalizedRepoPath,
          sha: null,
          data: null,
          storageBackend: 'local_gateway_fs',
        },
      };
    }
    const raw = fs.readFileSync(abs, 'utf8');
    const sha = this.computeLocalSha(raw);
    const data = JSON.parse(raw) as T;
    return {
      statusCode: 200,
      body: {
        exists: true,
        path: normalizedRepoPath,
        sha,
        data,
        storageBackend: 'local_gateway_fs',
        updatedAtMs: fs.statSync(abs).mtimeMs,
      },
    };
  }

  private async writeToLocalFs<T>(
    normalizedRepoPath: string,
    data: T,
    expectedSha: string | null
  ): Promise<{
    statusCode: number;
    body: {
      ok?: boolean;
      path?: string;
      sha?: string | null;
      data?: T;
      storageBackend?: RepositoryBackendKind;
      remoteSha?: string | null;
      remoteData?: unknown;
      error?: string;
    };
  }> {
    const abs = this.resolveSafeLocalPath(normalizedRepoPath);
    if (fs.existsSync(abs)) {
      const existingRaw = fs.readFileSync(abs, 'utf8');
      const currentSha = this.computeLocalSha(existingRaw);
      if (expectedSha && expectedSha !== currentSha) {
        let remoteData: unknown = null;
        try {
          remoteData = JSON.parse(existingRaw);
        } catch {
          remoteData = null;
        }
        return {
          statusCode: 409,
          body: {
            ok: false,
            path: normalizedRepoPath,
            storageBackend: 'local_gateway_fs',
            remoteSha: currentSha,
            remoteData,
            error: 'SHA optimistic concurrency mismatch — reload/merge remote state before saving.',
          },
        };
      }
    }

    fs.mkdirSync(path.dirname(abs), { recursive: true });
    const serialized = JSON.stringify(data, null, 2);
    const tmpPath = `${abs}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, serialized, 'utf8');
    fs.renameSync(tmpPath, abs);
    const newSha = this.computeLocalSha(serialized);
    return {
      statusCode: 200,
      body: {
        ok: true,
        path: normalizedRepoPath,
        sha: newSha,
        data,
        storageBackend: 'local_gateway_fs',
      },
    };
  }

  private async readFromGitHub<T>(
    normalizedRepoPath: string
  ): Promise<{ statusCode: number; body: RepositoryReadResult<T> | { error: string } }> {
    const url = `https://api.github.com/repos/${encodeURIComponent(this.githubOwner!)}/${encodeURIComponent(this.githubRepo!)}/contents/${normalizedRepoPath.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(this.githubBranch)}`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${this.githubToken!}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'path-to-cgl-gateway/2.5.0',
      },
    });

    if (res.status === 404) {
      return {
        statusCode: 404,
        body: {
          exists: false,
          path: normalizedRepoPath,
          sha: null,
          data: null,
          storageBackend: 'github_private_repo',
        },
      };
    }

    if (res.status === 403 || res.status === 429) {
      const retryAfter = res.headers.get('retry-after') || '60';
      return {
        statusCode: 429,
        body: { error: `GitHub API rate limit reached; retry after ${retryAfter}s.` },
      };
    }

    if (!res.ok) {
      return { statusCode: res.status, body: { error: `GitHub repository read failed (${res.status}).` } };
    }

    const payload = (await res.json()) as { content?: string; sha?: string };
    const decoded = Buffer.from(String(payload.content || '').replace(/\n/g, ''), 'base64').toString('utf8');
    const data = JSON.parse(decoded) as T;
    return {
      statusCode: 200,
      body: {
        exists: true,
        path: normalizedRepoPath,
        sha: payload.sha ?? null,
        data,
        storageBackend: 'github_private_repo',
      },
    };
  }

  private async writeToGitHub<T>(
    normalizedRepoPath: string,
    data: T,
    expectedSha: string | null,
    commitMessage: string
  ): Promise<{
    statusCode: number;
    body: {
      ok?: boolean;
      path?: string;
      sha?: string | null;
      data?: T;
      storageBackend?: RepositoryBackendKind;
      remoteSha?: string | null;
      remoteData?: unknown;
      error?: string;
    };
  }> {
    const url = `https://api.github.com/repos/${encodeURIComponent(this.githubOwner!)}/${encodeURIComponent(this.githubRepo!)}/contents/${normalizedRepoPath.split('/').map(encodeURIComponent).join('/')}`;
    const serialized = JSON.stringify(data, null, 2);
    const bodyObj: Record<string, unknown> = {
      message: commitMessage,
      content: Buffer.from(serialized, 'utf8').toString('base64'),
      branch: this.githubBranch,
    };
    if (expectedSha) {
      bodyObj.sha = expectedSha;
    }

    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${this.githubToken!}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
        'User-Agent': 'path-to-cgl-gateway/2.5.0',
      },
      body: JSON.stringify(bodyObj),
    });

    if (res.status === 409 || res.status === 422) {
      const latest = await this.readFromGitHub<T>(normalizedRepoPath);
      const latestBody = latest.body as RepositoryReadResult<T>;
      return {
        statusCode: 409,
        body: {
          ok: false,
          path: normalizedRepoPath,
          storageBackend: 'github_private_repo',
          remoteSha: latestBody.sha ?? null,
          remoteData: latestBody.data ?? null,
          error: 'GitHub repository SHA conflict — remote file updated concurrently.',
        },
      };
    }

    if (res.status === 403 || res.status === 429) {
      const retryAfter = res.headers.get('retry-after') || '60';
      return {
        statusCode: 429,
        body: {
          ok: false,
          storageBackend: 'github_private_repo',
          error: `GitHub API rate limit exceeded; retry after ${retryAfter}s.`,
        },
      };
    }

    if (!res.ok) {
      return {
        statusCode: res.status,
        body: {
          ok: false,
          storageBackend: 'github_private_repo',
          error: `GitHub repository write failed (${res.status}).`,
        },
      };
    }

    const json = (await res.json()) as { content?: { sha?: string } };
    return {
      statusCode: 200,
      body: {
        ok: true,
        path: normalizedRepoPath,
        sha: json.content?.sha ?? null,
        data,
        storageBackend: 'github_private_repo',
      },
    };
  }
}
