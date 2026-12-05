import type {
  MockTestDoc,
  QuestionDoc,
  ReportedQueryDoc,
  TestAttemptDoc,
} from '../types/exam';
import type { GroupRoomDoc } from './groupTestEngine';

export const MAX_EXAM_DRAFT_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const MAX_REPO_CACHE_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours
export const MAX_AI_CACHE_AGE_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
export const SESSION_EPOCH_SKEW_GRACE_MS = 500;

const OBSOLETE_CREDENTIAL_FIELDS = new Set([
  'currentPassword',
  'oldPassword',
  'previousPassword',
  'passwordHistory',
  'previousPasswordHashes',
  'oldPasswordHash',
  'previousLoginId',
  'previousLoginIds',
  'loginIdAliases',
  'oldLoginId',
]);

/**
 * Strips any legacy plaintext password, password history, or obsolete Login ID alias fields
 * from an object so only the canonical active credential value exists in storage.
 */
export function stripObsoleteCredentialFields<T extends Record<string, unknown>>(record: T): T {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (OBSOLETE_CREDENTIAL_FIELDS.has(key)) continue;
    cleaned[key] = value;
  }
  return cleaned as T;
}

/**
 * Checks whether an existing client/server session remains valid given the latest
 * credential update timestamp (password reset or Login ID change).
 * If credentials were updated strictly after the session was issued, the session is invalidated.
 */
export function isSessionValidForCredentialEpoch(params: {
  sessionIssuedAtMs?: number | null;
  credentialUpdatedAtMs?: number | null;
}): boolean {
  const credAt = params.credentialUpdatedAtMs;
  if (typeof credAt !== 'number' || !Number.isFinite(credAt) || credAt <= 0) {
    return true;
  }
  const issuedAt = params.sessionIssuedAtMs;
  if (typeof issuedAt !== 'number' || !Number.isFinite(issuedAt) || issuedAt <= 0) {
    // Legacy session without timestamp cannot survive an explicit credential rotation
    return false;
  }
  return issuedAt + SESSION_EPOCH_SKEW_GRACE_MS >= credAt;
}

/**
 * Ensures the session's recorded Login ID matches the current canonical Login ID.
 * If a Login ID was replaced, any session bound to the old Login ID is immediately invalid.
 */
export function isLoginIdCanonicalMatch(
  sessionLoginId: string | undefined | null,
  canonicalLoginId: string | undefined | null
): boolean {
  if (!canonicalLoginId || !canonicalLoginId.trim()) return false;
  if (!sessionLoginId || !sessionLoginId.trim()) return true;
  return sessionLoginId.trim().toLowerCase() === canonicalLoginId.trim().toLowerCase();
}

/**
 * Builds a deterministic fingerprint for detecting exact duplicate questions in the question bank.
 */
export function normalizeQuestionFingerprint(q: Pick<QuestionDoc, 'subject' | 'questionEn' | 'optionsEn'>): string {
  const normText = (value: string) =>
    String(value || '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .replace(/[^\p{L}\p{N}\s.+\-*/%=<>?]/gu, '')
      .trim();

  const stem = normText(q.questionEn);
  const opts = Array.isArray(q.optionsEn) ? q.optionsEn.map(normText).join('|') : '';
  return `${q.subject}::${stem}::${opts}`;
}

export interface DuplicateQuestionCleanupPlan {
  canonicalIdByDuplicateId: Record<string, string>;
  duplicateQuestionIdsToDelete: string[];
  updatedTests: Array<{
    testId: string;
    previousQuestionIds: string[];
    nextQuestionIds: string[];
  }>;
  duplicateGroupCount: number;
}

/**
 * Plans safe canonical deduplication of questions:
 * - Groups questions with identical `(subject, questionEn, optionsEn)`.
 * - Selects the canonical question to keep (preferring non-starter/admin-verified or most-referenced ID).
 * - Remaps any `MockTestDoc.questionIds` pointing to duplicates so no test breaks.
 * - Returns the exact duplicate IDs safe for hard deletion ONLY AFTER test remaps are saved.
 */
export function planDuplicateQuestionCleanup(params: {
  questions: readonly QuestionDoc[];
  tests: readonly MockTestDoc[];
  starterQuestionIds?: ReadonlySet<string>;
}): DuplicateQuestionCleanupPlan {
  const refCounts = new Map<string, number>();
  for (const t of params.tests) {
    for (const qId of t.questionIds) {
      refCounts.set(qId, (refCounts.get(qId) ?? 0) + 1);
    }
  }

  const groups = new Map<string, QuestionDoc[]>();
  for (const q of params.questions) {
    const fp = normalizeQuestionFingerprint(q);
    if (!fp || fp.endsWith('::::')) continue;
    const list = groups.get(fp);
    if (list) list.push(q);
    else groups.set(fp, [q]);
  }

  const canonicalIdByDuplicateId: Record<string, string> = {};
  const duplicateQuestionIdsToDelete: string[] = [];
  let duplicateGroupCount = 0;

  for (const group of groups.values()) {
    if (group.length <= 1) continue;
    duplicateGroupCount += 1;
    const sorted = [...group].sort((a, b) => {
      const aStarter = params.starterQuestionIds?.has(a.id) ? 1 : 0;
      const bStarter = params.starterQuestionIds?.has(b.id) ? 1 : 0;
      if (aStarter !== bStarter) return aStarter - bStarter; // prefer Firestore/custom canonical copy over static starter
      const aRefs = refCounts.get(a.id) ?? 0;
      const bRefs = refCounts.get(b.id) ?? 0;
      if (aRefs !== bRefs) return bRefs - aRefs;
      const aExplain = (a.explanationEn?.length ?? 0) + (a.questionHi?.length ?? 0);
      const bExplain = (b.explanationEn?.length ?? 0) + (b.questionHi?.length ?? 0);
      if (aExplain !== bExplain) return bExplain - aExplain;
      return a.id.localeCompare(b.id);
    });

    const canonical = sorted[0];
    for (let i = 1; i < sorted.length; i += 1) {
      const dup = sorted[i];
      canonicalIdByDuplicateId[dup.id] = canonical.id;
      duplicateQuestionIdsToDelete.push(dup.id);
    }
  }

  const updatedTests: DuplicateQuestionCleanupPlan['updatedTests'] = [];
  if (duplicateQuestionIdsToDelete.length > 0) {
    for (const t of params.tests) {
      let changed = false;
      const seen = new Set<string>();
      const nextIds: string[] = [];
      for (const qId of t.questionIds) {
        const mapped = canonicalIdByDuplicateId[qId] ?? qId;
        if (mapped !== qId) changed = true;
        if (!seen.has(mapped)) {
          seen.add(mapped);
          nextIds.push(mapped);
        } else {
          changed = true;
        }
      }
      if (changed) {
        updatedTests.push({
          testId: t.id,
          previousQuestionIds: [...t.questionIds],
          nextQuestionIds: nextIds,
        });
      }
    }
  }

  return {
    canonicalIdByDuplicateId,
    duplicateQuestionIdsToDelete,
    updatedTests,
    duplicateGroupCount,
  };
}

/**
 * Determines whether a temporary Group Exam room should be physically hard-deleted.
 * Permanent policy:
 * - ALWAYS preserve completed rooms and any room that contains finalized participant results.
 * - Physically hard-delete cancelled temporary rooms and expired/abandoned rooms with zero submissions.
 */
export function shouldHardDeleteGroupRoom(
  room: Pick<GroupRoomDoc, 'status' | 'expiresAtMs' | 'results'> & {
    submissionCount?: number;
  },
  nowMs = Date.now()
): boolean {
  const resultCount =
    typeof room.submissionCount === 'number'
      ? room.submissionCount
      : Object.keys(room.results || {}).length;

  // Never destroy required completed group exam results
  if (room.status === 'completed' || resultCount > 0) {
    return false;
  }

  if (room.status === 'cancelled' || room.status === 'expired') {
    return true;
  }

  if (
    (room.status === 'waiting' || room.status === 'ready') &&
    typeof room.expiresAtMs === 'number' &&
    room.expiresAtMs > 0 &&
    nowMs > room.expiresAtMs
  ) {
    return true;
  }

  return false;
}

export interface LocalStorageCleanupPlan {
  keysToDelete: string[];
  reasonsByKey: Record<string, string>;
}

/**
 * Plans physical removal of stale/obsolete keys from browser localStorage while strictly
 * preserving permanent local database, user preferences, and active today records.
 */
export function planLocalStorageHardCleanup(params: {
  entries: ReadonlyArray<{ key: string; value: string | null }>;
  todayDateKey: string;
  nowMs?: number;
  validTestIds?: ReadonlySet<string>;
  completedTestTimestampsByUid?: Readonly<Record<string, Readonly<Record<string, number>>>>;
}): LocalStorageCleanupPlan {
  const nowMs = params.nowMs ?? Date.now();
  const keysToDelete: string[] = [];
  const reasonsByKey: Record<string, string> = {};

  const mark = (key: string, reason: string) => {
    keysToDelete.push(key);
    reasonsByKey[key] = reason;
  };

  for (const { key, value } of params.entries) {
    if (!key) continue;

    // 1. Legacy Sankalp prefixes superseded by canonical getcgl_* keys
    if (
      key === 'sankalp_cgl_session_v1' ||
      key.startsWith('sankalp_exam_draft_') ||
      key.startsWith('sankalp_active_exam_v1_')
    ) {
      mark(key, 'legacy_superseded_key');
      continue;
    }

    // 2. Removed Dev Studio workspace keys
    if (key.startsWith('getcgl_devstudio_')) {
      mark(key, 'removed_feature_storage');
      continue;
    }

    // 3. Past-day daily automation markers (only today's marker is active)
    if (key.startsWith('getcgl_daily_suite_done_')) {
      const dateSuffix = key.slice('getcgl_daily_suite_done_'.length);
      if (dateSuffix !== params.todayDateKey) {
        mark(key, 'stale_daily_marker');
      }
      continue;
    }

    // 4. Stale repository cache entries past TTL or corrupted JSON
    if (key.startsWith('getcgl_repo_cache_v1_')) {
      if (!value) {
        mark(key, 'empty_repo_cache');
        continue;
      }
      try {
        const parsed = JSON.parse(value) as { cachedAtMs?: number; updatedAtMs?: number };
        const cacheTimestampMs =
          typeof parsed?.cachedAtMs === 'number'
            ? parsed.cachedAtMs
            : typeof parsed?.updatedAtMs === 'number'
              ? parsed.updatedAtMs
              : null;
        if (
          cacheTimestampMs === null ||
          nowMs - cacheTimestampMs > MAX_REPO_CACHE_AGE_MS
        ) {
          mark(key, 'expired_repo_cache');
        }
      } catch {
        mark(key, 'corrupted_repo_cache');
      }
      continue;
    }

    // 5. Expired, corrupted, or already-submitted exam drafts
    if (key.startsWith('getcgl_exam_draft_v1_')) {
      if (!value) {
        mark(key, 'empty_exam_draft');
        continue;
      }
      try {
        const parsed = JSON.parse(value) as {
          uid?: string;
          testId?: string;
          updatedAtMs?: number;
        };
        const updatedAtMs = typeof parsed?.updatedAtMs === 'number' ? parsed.updatedAtMs : 0;
        if (updatedAtMs <= 0 || nowMs - updatedAtMs > MAX_EXAM_DRAFT_AGE_MS) {
          mark(key, 'expired_exam_draft');
          continue;
        }
        if (
          params.validTestIds &&
          params.validTestIds.size > 0 &&
          parsed.testId &&
          !parsed.testId.startsWith('prac_') &&
          !parsed.testId.startsWith('group_') &&
          !params.validTestIds.has(parsed.testId)
        ) {
          mark(key, 'deleted_test_draft');
          continue;
        }
        if (parsed.uid && parsed.testId && params.completedTestTimestampsByUid) {
          const completedAt = params.completedTestTimestampsByUid[parsed.uid]?.[parsed.testId];
          if (typeof completedAt === 'number' && completedAt >= updatedAtMs) {
            mark(key, 'superseded_by_completed_attempt');
            continue;
          }
        }
      } catch {
        mark(key, 'corrupted_exam_draft');
      }
    }
  }

  return { keysToDelete, reasonsByKey };
}

/**
 * Builds a lookup map of latest completed attempt timestamp per `(uid, testId)`
 * so abandoned drafts older than an already-submitted attempt can be safely purged.
 */
export function buildCompletedAttemptTimestampMap(
  attempts: readonly TestAttemptDoc[]
): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const att of attempts) {
    if (!att.uid || !att.testId) continue;
    const raw = att.createdAt as
      | number
      | { toMillis?: () => number; seconds?: number }
      | undefined;
    const ts =
      typeof raw === 'number'
        ? raw
        : raw && typeof raw.toMillis === 'function'
          ? raw.toMillis()
          : raw && typeof raw.seconds === 'number'
            ? raw.seconds * 1000
            : 0;
    if (ts <= 0) continue;
    if (!out[att.uid]) out[att.uid] = {};
    out[att.uid][att.testId] = Math.max(out[att.uid][att.testId] ?? 0, ts);
  }
  return out;
}

/**
 * Keeps only tombstones required to suppress bundled starter records.
 * Non-starter IDs whose remote deletion has been confirmed are physically pruned.
 */
export function pruneObsoleteTombstones(params: {
  deletedIds: readonly string[];
  starterIds: ReadonlySet<string>;
  pendingDeleteIds?: ReadonlySet<string>;
}): string[] {
  const seen = new Set<string>();
  const kept: string[] = [];
  for (const id of params.deletedIds) {
    if (!id || seen.has(id)) continue;
    if (params.starterIds.has(id) || params.pendingDeleteIds?.has(id)) {
      seen.add(id);
      kept.push(id);
    }
  }
  return kept;
}

/**
 * Finds an existing active (`open`) question report submitted by the same student
 * for the same question so duplicate open report drafts are replaced in-place.
 */
export function findExistingOpenReportForQuestion(
  reports: readonly ReportedQueryDoc[],
  uid: string,
  questionId: string
): ReportedQueryDoc | null {
  const cleanUid = uid.trim();
  const cleanQid = questionId.trim();
  if (!cleanUid || !cleanQid) return null;
  return (
    reports.find(
      (r) => r.status === 'open' && r.uid === cleanUid && r.questionId === cleanQid
    ) ?? null
  );
}

/**
 * Partitions reported queries strictly into Pending (`open`) and Completed (`resolved`) queues.
 */
export function partitionReportsByStatus(reports: readonly ReportedQueryDoc[]): {
  pending: ReportedQueryDoc[];
  completed: ReportedQueryDoc[];
} {
  const pending: ReportedQueryDoc[] = [];
  const completed: ReportedQueryDoc[] = [];
  for (const r of reports) {
    if (r.status === 'open') pending.push(r);
    else completed.push(r);
  }
  pending.sort((a, b) => b.createdAtMs - a.createdAtMs);
  completed.sort((a, b) => (b.resolvedAtMs || b.createdAtMs) - (a.resolvedAtMs || a.createdAtMs));
  return { pending, completed };
}
