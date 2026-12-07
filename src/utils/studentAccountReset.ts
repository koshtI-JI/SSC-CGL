import type { LocalFallbackDatabase } from './localFallbackStore';
import { clearVocabSrsForUser } from './vocabDeck';
import { clearCalcDrillStatsForUser } from './calculationDrill';
import { clearGiftAndStarredForUser } from './giftAndFocusConfig';
import { clearOfflineExamDraftsForStudent } from './indexedDbStore';

export const APPLIED_RESET_EPOCH_PREFIX = 'getcgl_applied_reset_at_v1_';

export interface ResetPurgeCounts {
  clearedAttempts: number;
  clearedXpEntries: number;
  clearedVault: number;
  clearedDailyStats: number;
  clearedPermanentReports: number;
  clearedSessionLogs: number;
  clearedSupportTickets: number;
  clearedReportedQueries: number;
  clearedPendingOps: number;
}

export function buildFreshStudentProfilePatch(nowMs: number) {
  return {
    syllabusMastery: {},
    physicalChecklist: {
      height: false,
      walking: false,
      cycling: false,
    },
    selectedTier: 'tier1' as const,
    dailyQuestionTarget: 100,
    optInPaper2Jso: false,
    optInPaper3Aao: false,
    lastResetAtMs: nowMs,
  };
}

export function buildFreshLeaderboardPatch() {
  return {
    totalXp: 0,
    testsAttempted: 0,
    bestScore: 0,
    avgAccuracy: 0,
    totalTimeSec: 0,
    accuracyCorrectTotal: 0,
    accuracyAttemptedTotal: 0,
    bestScorePercent: 0,
    bestScoreMax: 0,
  };
}

/**
 * Identifies every per-student browser storage key belonging to `uid` that stores
 * learning progress, streaks, drafts, bookmarks, syllabus cache, or backups.
 * Deliberately preserves global app theme, auth session, and other students' keys.
 */
export function isStudentScopedStorageKey(key: string, uid: string): boolean {
  const cleanUid = uid.trim();
  if (!cleanUid || !key) return false;

  const exactKeys = new Set([
    `getcgl_progress_backup_${cleanUid}`,
    `getcgl_daily_goal_${cleanUid}`,
    `getcgl_vocab_srs_v1_${cleanUid}`,
    `getcgl_dest_history_v1_${cleanUid}`,
    `getcgl_calc_drill_stats_v1_${cleanUid}`,
    `getcgl_study_gift_v1_${cleanUid}`,
    `getcgl_starred_revision_v1_${cleanUid}`,
    `getcgl_mistake_tags_v1_${cleanUid}`,
    `getcgl_rank_step_v1_${cleanUid}`,
    `sankalp_rank_step_v1_${cleanUid}`,
    `getcgl_popup_quiz_state_v1_${cleanUid}`,
    `getcgl_active_exam_v1_${cleanUid}`,
    `sankalp_active_exam_v1_${cleanUid}`,
    `getcgl_fs_group_rooms_v1_${cleanUid}`,
  ]);

  if (exactKeys.has(key)) return true;

  const prefixes = [
    `getcgl_exam_draft_v1_${cleanUid}_`,
    `getcgl_exam_draft_${cleanUid}_`,
    `sankalp_exam_draft_${cleanUid}_`,
    `getcgl_repo_cache_v1_private-data/v1/students/${cleanUid}/`,
  ];

  return prefixes.some((prefix) => key.startsWith(prefix));
}

/**
 * Completely resets all learning progress, history, queues, and derived records
 * for `uid` inside a `LocalFallbackDatabase` draft so the account returns to 0
 * like a brand-new student while keeping login credentials and identity intact.
 */
export function purgeStudentFromLocalDbDraft(
  draft: LocalFallbackDatabase,
  uid: string,
  nowMs: number
): ResetPurgeCounts {
  const cleanUid = uid.trim();
  const counts: ResetPurgeCounts = {
    clearedAttempts: 0,
    clearedXpEntries: 0,
    clearedVault: 0,
    clearedDailyStats: 0,
    clearedPermanentReports: 0,
    clearedSessionLogs: 0,
    clearedSupportTickets: 0,
    clearedReportedQueries: 0,
    clearedPendingOps: 0,
  };

  if (!cleanUid) return counts;

  const removedAttemptIds = new Set<string>();
  for (const [attId, att] of Object.entries(draft.attempts)) {
    if (att.uid === cleanUid) {
      delete draft.attempts[attId];
      delete draft.attemptResponses[attId];
      removedAttemptIds.add(attId);
      counts.clearedAttempts += 1;
    }
  }

  const removedXpIds = new Set<string>();
  for (const [xpId, xp] of Object.entries(draft.xpLedger)) {
    if (xp.uid === cleanUid) {
      delete draft.xpLedger[xpId];
      removedXpIds.add(xpId);
      counts.clearedXpEntries += 1;
    }
  }

  if (draft.revisionVault[cleanUid]) {
    counts.clearedVault = Object.keys(draft.revisionVault[cleanUid]).length;
    delete draft.revisionVault[cleanUid];
  }

  if (draft.dailyStats?.[cleanUid]) {
    counts.clearedDailyStats = Object.keys(draft.dailyStats[cleanUid]).length;
    delete draft.dailyStats[cleanUid];
  }

  const removedReportIds = new Set<string>();
  if (draft.permanentDailyReports) {
    for (const [repId, rep] of Object.entries(draft.permanentDailyReports)) {
      if (rep.uid === cleanUid) {
        delete draft.permanentDailyReports[repId];
        removedReportIds.add(repId);
        counts.clearedPermanentReports += 1;
      }
    }
  }

  for (const [logId, log] of Object.entries(draft.sessionLogs ?? {})) {
    if (log.uid === cleanUid) {
      delete draft.sessionLogs[logId];
      counts.clearedSessionLogs += 1;
    }
  }

  const removedTicketIds = new Set<string>();
  for (const [ticketId, ticket] of Object.entries(draft.supportTickets ?? {})) {
    if (ticket.uid === cleanUid) {
      delete draft.supportTickets[ticketId];
      removedTicketIds.add(ticketId);
      counts.clearedSupportTickets += 1;
    }
  }

  const removedQueryIds = new Set<string>();
  for (const [qId, rep] of Object.entries(draft.reportedQueries ?? {})) {
    if (rep.uid === cleanUid) {
      delete draft.reportedQueries[qId];
      removedQueryIds.add(qId);
      counts.clearedReportedQueries += 1;
    }
  }

  if (draft.deletedIds?.revisionVault) {
    const revPrefix = `${cleanUid}::`;
    draft.deletedIds.revisionVault = draft.deletedIds.revisionVault.filter(
      (entry) => !entry.startsWith(revPrefix)
    );
  }

  // Purge any pending or failed sync ops targeting this student's cleared records
  // so stale offline writes can NEVER resurrect deleted attempts/XP/vault items in Firestore.
  const isOpForResetStudent = (op: { entity: string; docId: string; uid?: string }): boolean => {
    if (op.uid === cleanUid) return true;
    if (
      (op.entity === 'student' || op.entity === 'leaderboard') &&
      op.docId === cleanUid
    ) {
      return true;
    }
    if (op.entity === 'attempt' && removedAttemptIds.has(op.docId)) return true;
    if (op.entity === 'xpLedger' && removedXpIds.has(op.docId)) return true;
    if (op.entity === 'permanentDailyReport' && removedReportIds.has(op.docId)) return true;
    if (op.entity === 'supportTicket' && removedTicketIds.has(op.docId)) return true;
    if (op.entity === 'reportedQuery' && removedQueryIds.has(op.docId)) return true;
    if (
      (op.entity === 'revisionItem' || op.entity === 'revisionItemDelete' || op.entity === 'dailyStats') &&
      op.docId.startsWith(`${cleanUid}::`)
    ) {
      return true;
    }
    return false;
  };

  if (Array.isArray(draft.pendingSyncOps)) {
    const before = draft.pendingSyncOps.length;
    draft.pendingSyncOps = draft.pendingSyncOps.filter((op) => !isOpForResetStudent(op));
    counts.clearedPendingOps += before - draft.pendingSyncOps.length;
  }
  if (Array.isArray(draft.failedSyncOps)) {
    const before = draft.failedSyncOps.length;
    draft.failedSyncOps = draft.failedSyncOps.filter((op) => !isOpForResetStudent(op));
    counts.clearedPendingOps += before - draft.failedSyncOps.length;
  }

  if (draft.leaderboard[cleanUid]) {
    draft.leaderboard[cleanUid] = {
      ...draft.leaderboard[cleanUid],
      ...buildFreshLeaderboardPatch(),
      updatedAt: nowMs,
    };
  }

  if (draft.students[cleanUid]) {
    draft.students[cleanUid] = {
      ...draft.students[cleanUid],
      ...buildFreshStudentProfilePatch(nowMs),
      updatedAt: nowMs,
    };
  }

  return counts;
}

export interface KeyEnumerableStorage {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Removes all per-student progress keys from localStorage, clears module-level
 * in-memory caches, and clears IndexedDB exam drafts for `uid`.
 */
export async function clearStudentBrowserState(
  uid: string,
  storageOverride?: KeyEnumerableStorage | null
): Promise<number> {
  const cleanUid = uid.trim();
  if (!cleanUid) return 0;

  clearVocabSrsForUser(cleanUid);
  clearCalcDrillStatsForUser(cleanUid);
  clearGiftAndStarredForUser(cleanUid);

  let removedCount = 0;
  const storage =
    storageOverride !== undefined
      ? storageOverride
      : typeof localStorage !== 'undefined'
        ? localStorage
        : null;

  if (storage) {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < storage.length; i += 1) {
        const k = storage.key(i);
        if (k && isStudentScopedStorageKey(k, cleanUid)) {
          keysToRemove.push(k);
        }
      }
      for (const k of keysToRemove) {
        storage.removeItem(k);
        removedCount += 1;
      }
    } catch {
      // Ignore storage errors
    }
  }

  try {
    removedCount += await clearOfflineExamDraftsForStudent(cleanUid);
  } catch {
    // Ignore IndexedDB errors in non-browser/private contexts
  }

  return removedCount;
}

export function getAppliedResetEpochMs(
  uid: string,
  storageOverride?: Pick<Storage, 'getItem'> | null
): number {
  const cleanUid = uid.trim();
  if (!cleanUid) return 0;
  const storage =
    storageOverride !== undefined
      ? storageOverride
      : typeof localStorage !== 'undefined'
        ? localStorage
        : null;
  if (!storage) return 0;
  try {
    const raw = Number(storage.getItem(`${APPLIED_RESET_EPOCH_PREFIX}${cleanUid}`));
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  } catch {
    return 0;
  }
}

export function setAppliedResetEpochMs(
  uid: string,
  resetAtMs: number,
  storageOverride?: Pick<Storage, 'setItem'> | null
): void {
  const cleanUid = uid.trim();
  if (!cleanUid || !Number.isFinite(resetAtMs) || resetAtMs <= 0) return;
  const storage =
    storageOverride !== undefined
      ? storageOverride
      : typeof localStorage !== 'undefined'
        ? localStorage
        : null;
  if (!storage) return;
  try {
    storage.setItem(`${APPLIED_RESET_EPOCH_PREFIX}${cleanUid}`, String(Math.round(resetAtMs)));
  } catch {
    // Ignore storage errors
  }
}

export function shouldApplyRemoteAccountReset(
  uid: string,
  remoteLastResetAtMs: number | undefined,
  storageOverride?: Pick<Storage, 'getItem'> | null
): boolean {
  if (typeof remoteLastResetAtMs !== 'number' || !Number.isFinite(remoteLastResetAtMs) || remoteLastResetAtMs <= 0) {
    return false;
  }
  const applied = getAppliedResetEpochMs(uid, storageOverride);
  return remoteLastResetAtMs > applied;
}
