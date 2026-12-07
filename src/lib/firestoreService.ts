import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentReference,
  type Unsubscribe,
} from 'firebase/firestore';
import { aiGenerateDailyPack, aiGenerateQuestions, registerAiUsageReporter, type AiUsageEvent } from './aiClient';
import {
  CameraState,
  DEFAULT_SCORING_CONFIG,
  PresenceStatus,
  ProctorCandidateDoc,
  ProctorRoomDoc,
  type AiUsageStatDoc,
  type AssessmentKind,
  type CameraPolicy,
  type CohortAvatarProfile,
  type CohortTaskDoc,
  type CorrectedQuestionOverrideDoc,
  type DailyStatsDoc,
  type DifficultyLevel,
  type ExamTier,
  type LanguageMode,
  type LeaderboardEntry,
  type MockTestDoc,
  type PermanentDailyReportDoc,
  type PhysicalChecklistState,
  type ProgressBackupAttemptSummary,
  type ProgressBackupDoc,
  type QuestionDoc,
  type QuestionInput,
  type QuestionResponseState,
  type ReportedQueryDoc,
  type RevisionItemDoc,
  type ScoringConfig,
  type StudentPresenceDoc,
  type StudentProfile,
  type StudentSessionLogDoc,
  type SubjectKey,
  type SupportTicketDoc,
  type TestAttemptDoc,
  type TestDraftDoc,
  type TopicMasteryEntry,
  type VipInvite,
  type XpLedgerEntryDoc,
} from '../types/exam';
import {
  STARTER_QUESTIONS,
  STARTER_TASKS,
  STARTER_TESTS,
} from '../data/sscStarterBank';
import {
  getBuiltInContentSuppression,
  loadStaticQuestionsForTier,
  setBuiltInContentSuppression,
  subscribeBuiltInContentSuppression,
} from './questionService';
import {
  applyActivityMultiplier,
  buildAdaptiveQuestionSelection,
  buildDailySectionalTestId,
  calculateTestOutcome,
  computeTaskProgress,
  computeUpdatedLeaderboardStats,
  DAILY_MOCK_PREFIX,
  formatDailyMockTitle,
  formatDailySectionalTitle,
  getIstDateKey,
  getIstDayEndMs,
  getIstUnderscoreDateKey,
  getLocalDateKey,
  isAttemptComplete,
  isTaskExpired,
  loginIdToKey,
  selectCustomMockQuestions,
} from '../utils/examEngine';
import {
  resolveDeterministicAttemptId,
  resolveDeterministicXpLedgerId,
} from '../utils/examTimer';
import { resolveSyllabusChapter } from '../utils/dreamPostCatalog';
import {
  doesQuestionMatchSyllabusSelection,
  findSyllabusChapterByValue,
} from '../utils/syllabusCatalog';
import {
  assembleTier1Questions,
  TIER1_NEGATIVE_MARKS,
  TIER1_POSITIVE_MARKS,
  TIER1_SECTION_DURATION_SEC,
  TIER1_SECTION_ORDER,
  TIER1_TOTAL_DURATION_MINUTES,
} from '../utils/tier1Engine';
import {
  assembleTier2Questions,
  assembleTier2SpecializedPool,
  TIER2_NEGATIVE_MARKS,
  TIER2_OFFICIAL_2026_MODULE_DURATIONS_SEC,
  TIER2_POSITIVE_MARKS,
  TIER2_SECTION_DURATION_SEC,
  TIER2_SECTION_ORDER,
  TIER2_TOTAL_DURATION_MINUTES,
} from '../utils/tier2Engine';
import { isCoreExamPoolQuestion } from '../utils/sscExamIntelligence';
import { formatYearTagFromMetadata, normalizeQuestionDoc } from '../utils/questionSchema';
import { recordAdminAuditEntry } from '../utils/adminAuditTrail';
import {
  clearFirestoreQuotaExceeded,
  isFirestoreQuotaExceeded,
  isQuotaExceededError,
  markFirestoreQuotaExceeded,
  raceWithWriteTimeout,
} from '../utils/firestoreQuota';
import {
  addTombstone,
  mergeByIdWithTombstones,
  mutateLocalDb,
  pruneObsoleteLocalTombstones,
  queuePendingSyncOp,
  readLocalDb,
  removeLocalCorrectedOverride,
  removePendingOpsForTarget,
  removeTombstone,
  sanitizeVipInviteForStorage,
  shouldFallbackToLocalOnError,
  subscribeLocalDb,
  type FailedSyncOp,
  type PendingSyncOp,
} from '../utils/localFallbackStore';
import {
  classifySyncFailure,
  computeSyncHealthState,
  getNextSyncRetryDelayMs,
  isPendingOpReadyForRetry,
  recordTransientOpRetry,
  requeueFailedOpsForRetry,
  selectAutoRecoverableFailedOps,
  sortPendingOpsByDependency,
  toPermanentFailedOp,
  type SyncHealthState,
} from '../utils/cloudFirstSync';
import {
  DEFAULT_PLATFORM_CONFIG,
  normalizePlatformConfig,
  type PlatformConfig,
} from '../utils/platformConfig';
import { resolveAssessmentKind } from '../utils/cutoffEvaluator';
import {
  fetchStrictStaticGKSelection,
  getAllStaticGkQuestionDocs,
  isGeneralAwarenessSubjectOrTopic,
  isGenericGaTopicRequest,
} from '../utils/staticGkBank';
import {
  cacheMockCatalogForOffline,
  deleteOfflineExamDraft,
  deleteOfflineMockPack,
  getOfflineExamDraft,
  getOfflineMockPack,
  listOfflineMockPacks,
  pruneExpiredAiCache,
  pruneExpiredOfflineExamDrafts,
  pruneStaleOfflineMockPacks,
  saveOfflineExamDraft,
  saveOfflineMockPack,
  type OfflineMockPack,
} from '../utils/indexedDbStore';
import {
  ADMIN_PREVIEW_UID,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  applyCorrectedQuestionOverrides,
  isRealCohortStudentUid,
  isValidAvatarDataUrl,
} from '../utils/sessionAndOverrides';
import {
  hashPasswordSecure,
  sha256Hex,
  verifyPasswordHash,
} from '../utils/passwordHash';
import { planSyncDocMutation } from '../utils/syncReplayPlanner';
import {
  buildCompletedAttemptTimestampMap,
  findExistingOpenReportForQuestion,
  isLoginIdCanonicalMatch,
  isSessionValidForCredentialEpoch,
  MAX_AI_CACHE_AGE_MS,
  MAX_EXAM_DRAFT_AGE_MS,
  planDuplicateQuestionCleanup,
  planLocalStorageHardCleanup,
} from '../utils/dataReplacementPolicy';
import { cleanupObsoleteAppCaches } from '../utils/cacheCleanup';
import { purgeExpiredGroupRoomsFromFirestore } from './groupRoomFirestore';
import { repositoryAuthService, repositorySyncService } from '../storage/repositoryDataAdapter';
import {
  buildFreshLeaderboardPatch,
  buildFreshStudentProfilePatch,
  clearStudentBrowserState,
  purgeStudentFromLocalDbDraft,
  setAppliedResetEpochMs,
  shouldApplyRemoteAccountReset,
} from '../utils/studentAccountReset';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '_');
}

class DomainValidationError extends Error {}

export class SmartTopicShortfallError extends DomainValidationError {
  readonly topic: string;
  readonly subject: SubjectKey;
  readonly availableCount: number;
  readonly requestedCount: number;

  constructor(params: {
    topic: string;
    subject: SubjectKey;
    availableCount: number;
    requestedCount: number;
    message?: string;
  }) {
    super(
      params.message ||
        `Only ${params.availableCount} verified "${params.topic}" question(s) are available right now (requested ${params.requestedCount}). Choose whether to launch with ${params.availableCount} questions or switch to a broader test.`
    );
    this.name = 'SmartTopicShortfallError';
    this.topic = params.topic;
    this.subject = params.subject;
    this.availableCount = params.availableCount;
    this.requestedCount = params.requestedCount;
  }
}

function extractCreatedOrUpdatedMs(raw: unknown): number {
  if (!raw) return 0;
  if (typeof raw === 'number') return raw;
  if (typeof (raw as { toMillis?: () => number }).toMillis === 'function') {
    return (raw as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function mapRemoteVipInvite(id: string, rawData: Record<string, unknown>): VipInvite {
  return sanitizeVipInviteForStorage({
    id,
    loginId: typeof rawData.loginId === 'string' ? rawData.loginId : id,
    displayName: typeof rawData.displayName === 'string' ? rawData.displayName : id,
    targetPost: typeof rawData.targetPost === 'string' ? rawData.targetPost : 'ASO in MEA',
    slotNumber: typeof rawData.slotNumber === 'number' ? rawData.slotNumber : 1,
    active: Boolean(rawData.active),
    passwordHash: typeof rawData.passwordHash === 'string' ? rawData.passwordHash : '',
    legacyPlaintextDetected:
      typeof rawData.currentPassword === 'string' && rawData.currentPassword.length > 0,
    createdAt: rawData.createdAt,
    updatedAt: rawData.updatedAt,
  });
}

function handleSubscriptionError(err: unknown, op: OperationType, path: string): void {
  if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
    if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    return;
  }
  console.warn(`Firestore subscription fallback (${op} ${path}):`, err);
}

async function executeWriteWithLocalFallback<T>(params: {
  tryRemote: () => Promise<T>;
  applyLocal: () => T;
  op?: Omit<PendingSyncOp, 'key' | 'queuedAtMs'>;
}): Promise<T> {
  if (isFirestoreQuotaExceeded()) {
    const res = params.applyLocal();
    if (params.op) {
      mutateLocalDb((draft) => {
        queuePendingSyncOp(draft, params.op!);
      });
    }
    return res;
  }
  try {
    return await raceWithWriteTimeout(params.tryRemote());
  } catch (err) {
    if (err instanceof DomainValidationError) throw err;
    if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      const res = params.applyLocal();
      if (params.op) {
        mutateLocalDb((draft) => {
          queuePendingSyncOp(draft, params.op!);
        });
      }
      return res;
    }
    throw err;
  }
}

export function getNormalizedStarterTests(): MockTestDoc[] {
  return STARTER_TESTS.map((t) => ({
    id: t.seedId,
    title: t.title,
    subjectScope: t.subjectScope,
    durationMinutes: t.durationMinutes,
    positiveMarks: t.positiveMarks,
    negativeMarks: t.negativeMarks,
    questionIds: t.questionSeedIds,
    questionCount: t.questionSeedIds.length,
    published: true,
    createdBy: 'starter_bank',
    updatedAt: 1,
  }));
}

export function getNormalizedStarterTasks(): CohortTaskDoc[] {
  return STARTER_TASKS.map((t) => ({
    id: t.seedId,
    title: t.title,
    description: t.description,
    targetTests: t.targetTests,
    targetSubject: t.targetSubject,
    bonusXp: t.bonusXp,
    dueDate: t.dueDate,
    active: t.active,
    updatedAt: 1,
  }));
}

export { sha256Hex };

// --- Pure ID + Password Admin Credentials ---

export interface AdminCredentialsStatus {
  initialized: boolean;
  reachable: boolean;
  adminId?: string;
  reason?: string;
}

export async function getAdminCredentialsStatus(): Promise<AdminCredentialsStatus> {
  const localCreds = readLocalDb().adminCredentials;
  const canFetchRemote =
    !isFirestoreQuotaExceeded() &&
    (typeof navigator === 'undefined' || navigator.onLine !== false);
  if (canFetchRemote) {
    try {
      const snap = await raceWithWriteTimeout(
        getDoc(doc(db, 'settings', 'adminCredentials')),
        2500
      );
      if (snap.exists()) {
        const data = snap.data() as { adminId?: string; passwordHash?: string; updatedAt?: unknown };
        if (data.adminId && data.passwordHash) {
          const remoteMs = extractCreatedOrUpdatedMs(data.updatedAt);
          if (localCreds && localCreds.updatedAtMs > remoteMs) {
            return { initialized: true, reachable: true, adminId: localCreds.adminId };
          }
          mutateLocalDb((draft) => {
            draft.adminCredentials = {
              adminId: data.adminId!,
              passwordHash: data.passwordHash!,
              updatedAtMs: remoteMs || Date.now(),
            };
          });
          return { initialized: true, reachable: true, adminId: data.adminId };
        }
      }
      // Authoritatively reached Firestore and confirmed document does not exist
      if (localCreds?.adminId && localCreds?.passwordHash) {
        return { initialized: true, reachable: true, adminId: localCreds.adminId };
      }
      return { initialized: false, reachable: true };
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      if (localCreds?.adminId && localCreds?.passwordHash) {
        return {
          initialized: true,
          reachable: false,
          adminId: localCreds.adminId,
          reason: 'Using cached Admin credentials while cloud verification is temporarily unavailable.',
        };
      }
      // SECURITY (Fail-Closed): Never expose First-Time Setup when cloud verification failed!
      return {
        initialized: true,
        reachable: false,
        reason:
          'Cannot reach Firestore to verify Admin setup status (offline, timeout, or quota limit). First-time setup is blocked until connection is restored.',
      };
    }
  }
  if (localCreds?.adminId && localCreds?.passwordHash) {
    return {
      initialized: true,
      reachable: false,
      adminId: localCreds.adminId,
      reason: 'Offline or quota-limited mode: using cached Admin credentials.',
    };
  }
  return {
    initialized: true,
    reachable: false,
    reason:
      'Device is offline or Firestore quota is currently active. Reconnect to verify Admin account status.',
  };
}

export async function saveAdminCredentials(
  adminId: string,
  password: string,
  options?: { requireUninitialized?: boolean }
): Promise<string> {
  const cleanId = adminId.trim().toLowerCase().slice(0, 120);
  if (cleanId.length < 2) {
    throw new DomainValidationError('Admin ID must be at least 2 characters.');
  }
  if (password.length < 6) {
    throw new DomainValidationError('Master Password must be at least 6 characters.');
  }

  if (options?.requireUninitialized) {
    const canVerify =
      !isFirestoreQuotaExceeded() &&
      (typeof navigator === 'undefined' || navigator.onLine !== false);
    if (!canVerify) {
      throw new DomainValidationError(
        'Cannot complete first-time Admin setup while offline or quota-limited.'
      );
    }
    const existingSnap = await raceWithWriteTimeout(
      getDoc(doc(db, 'settings', 'adminCredentials')),
      2500
    );
    if (existingSnap.exists()) {
      throw new DomainValidationError(
        'Super Admin credentials already exist. Sign in with your existing Admin ID and Master Password.'
      );
    }
  }

  const passwordHash = await hashPasswordSecure('admin', password);
  const rotatedAtMs = Date.now();
  const applyLocal = () => {
    mutateLocalDb((draft) => {
      // Replace canonically: previous adminId/passwordHash are overwritten with zero history
      draft.adminCredentials = {
        adminId: cleanId,
        passwordHash,
        updatedAtMs: rotatedAtMs,
      };
    });
    return cleanId;
  };

  const savedId = await executeWriteWithLocalFallback({
    tryRemote: async () => {
      await setDoc(doc(db, 'settings', 'adminCredentials'), {
        adminId: cleanId,
        passwordHash,
        credentialUpdatedAtMs: rotatedAtMs,
        updatedAt: serverTimestamp(),
      });
      return applyLocal();
    },
    applyLocal,
    op: { entity: 'adminCredentials', docId: 'adminCredentials' },
  });

  // Sync updated admin credential hash if an admin gateway session is active, revoke prior tokens, and re-authenticate
  await repositorySyncService.syncGatewayAdminAuthRecord(cleanId, passwordHash);
  await repositoryAuthService.revokeUserGatewaySessions(ADMIN_PREVIEW_UID);
  const refreshed = await repositoryAuthService.authenticateWithGateway({
    role: 'admin',
    uid: ADMIN_PREVIEW_UID,
    loginId: cleanId,
    displayName: cleanId,
    password,
  });
  if (refreshed.ok) {
    await repositorySyncService.syncGatewayAdminAuthRecord(cleanId, passwordHash);
  }

  return savedId;
}

export async function verifyAdminLogin(
  adminId: string,
  password: string
): Promise<{ ok: boolean; adminId?: string; error?: string }> {
  const cleanId = adminId.trim().toLowerCase();
  let creds = readLocalDb().adminCredentials;

  const canFetchRemote =
    !isFirestoreQuotaExceeded() &&
    (typeof navigator === 'undefined' || navigator.onLine !== false);
  if (canFetchRemote) {
    try {
      const snap = await raceWithWriteTimeout(
        getDoc(doc(db, 'settings', 'adminCredentials')),
        2500
      );
      if (snap.exists()) {
        const data = snap.data() as {
          adminId?: string;
          passwordHash?: string;
          credentialUpdatedAtMs?: number;
          updatedAt?: unknown;
        };
        if (data.adminId && data.passwordHash) {
          const remoteMs =
            typeof data.credentialUpdatedAtMs === 'number' && Number.isFinite(data.credentialUpdatedAtMs)
              ? data.credentialUpdatedAtMs
              : extractCreatedOrUpdatedMs(data.updatedAt);
          if (!creds || remoteMs >= creds.updatedAtMs) {
            creds = {
              adminId: data.adminId,
              passwordHash: data.passwordHash,
              updatedAtMs: remoteMs || Date.now(),
            };
            mutateLocalDb((draft) => {
              draft.adminCredentials = creds;
            });
          }
        }
      }
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    }
  }

  if (!creds || !creds.adminId || !creds.passwordHash) {
    return {
      ok: false,
      error:
        'Unable to verify Super Admin credentials right now. Check your connection and retry.',
    };
  }
  const passwordValid = await verifyPasswordHash('admin', password, creds.passwordHash);
  if (cleanId !== creds.adminId.toLowerCase() || !passwordValid) {
    return { ok: false, error: 'Invalid Admin ID or Master Password.' };
  }
  return { ok: true, adminId: creds.adminId };
}

export async function restoreAdminSession(
  adminId: string,
  sessionIssuedAtMs?: number
): Promise<boolean> {
  const target = adminId.trim().toLowerCase();
  const localCreds = readLocalDb().adminCredentials;

  const canFetchRemote =
    !isFirestoreQuotaExceeded() &&
    (typeof navigator === 'undefined' || navigator.onLine !== false);
  if (canFetchRemote) {
    try {
      const snap = await raceWithWriteTimeout(
        getDoc(doc(db, 'settings', 'adminCredentials')),
        1500
      );
      if (snap.exists()) {
        const data = snap.data() as {
          adminId?: string;
          passwordHash?: string;
          credentialUpdatedAtMs?: number;
          updatedAt?: unknown;
        };
        const credUpdatedMs =
          typeof data.credentialUpdatedAtMs === 'number' && Number.isFinite(data.credentialUpdatedAtMs)
            ? data.credentialUpdatedAtMs
            : undefined;
        if (data.adminId && data.passwordHash) {
          mutateLocalDb((draft) => {
            draft.adminCredentials = {
              adminId: data.adminId!,
              passwordHash: data.passwordHash!,
              updatedAtMs: credUpdatedMs || extractCreatedOrUpdatedMs(data.updatedAt) || Date.now(),
            };
          });
        }
        if (!isLoginIdCanonicalMatch(target, data.adminId)) {
          return false;
        }
        if (
          typeof sessionIssuedAtMs === 'number' &&
          !isSessionValidForCredentialEpoch({
            sessionIssuedAtMs,
            credentialUpdatedAtMs: credUpdatedMs,
          })
        ) {
          return false;
        }
        return true;
      }
      return false;
    } catch {
      // Fall back to local verification below
    }
  }

  if (!localCreds?.adminId || !isLoginIdCanonicalMatch(target, localCreds.adminId)) {
    return false;
  }
  if (
    typeof sessionIssuedAtMs === 'number' &&
    !isSessionValidForCredentialEpoch({
      sessionIssuedAtMs,
      credentialUpdatedAtMs: localCreds.updatedAtMs,
    })
  ) {
    return false;
  }
  return true;
}

// --- Pure ID + Password VIP Student Login ---

export async function verifyStudentLogin(
  loginId: string,
  password: string
): Promise<{ ok: boolean; student?: StudentProfile; error?: string }> {
  const cleanLoginId = loginId.trim().toLowerCase();
  if (!cleanLoginId || !password) {
    return { ok: false, error: 'Please enter both Student ID and Password.' };
  }

  const key = loginIdToKey(cleanLoginId);
  const localDbBefore = readLocalDb();
  const deletedInvites = new Set(localDbBefore.deletedIds.vipInvites);
  let remoteInvites: VipInvite[] = [];

  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  let remoteLoginReachable = !isFirestoreQuotaExceeded() && !isOffline;
  if (remoteLoginReachable) {
    try {
      const inviteSnap = await raceWithWriteTimeout(getDoc(doc(db, 'vipInvites', key)), 1500);
      if (inviteSnap.exists()) {
        remoteInvites.push(mapRemoteVipInvite(inviteSnap.id, inviteSnap.data() as Record<string, unknown>));
      }
      const hasMatchInSingle = remoteInvites.some(
        (c) => c.loginId.trim().toLowerCase() === cleanLoginId
      );
      if (!hasMatchInSingle) {
        const allInvitesSnap = await raceWithWriteTimeout(
          getDocs(
            query(collection(db, 'vipInvites'), where('slotNumber', '>=', 1), where('slotNumber', '<=', 5))
          ),
          1500
        );
        const queried = allInvitesSnap.docs.map((d) =>
          mapRemoteVipInvite(d.id, d.data() as Record<string, unknown>)
        );
        const seen = new Set(queried.map((qInv) => qInv.id));
        for (const single of remoteInvites) {
          if (!seen.has(single.id)) queried.push(single);
        }
        remoteInvites = queried;
      }
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      if (shouldFallbackToLocalOnError(err)) remoteLoginReachable = false;
    }
  }

  const mergedInvites = mergeByIdWithTombstones({
    remoteItems: remoteInvites,
    localItems: Object.values(localDbBefore.vipInvites).map((i) => sanitizeVipInviteForStorage(i)),
    deletedIds: Array.from(deletedInvites),
    getId: (i) => i.id,
  });

  const invite =
    mergedInvites.find((inv) => inv.loginId.trim().toLowerCase() === cleanLoginId) ?? null;

  if (!invite) {
    return {
      ok: false,
      error: 'Student ID not found. Ask your Super Admin to create your ID & Password.',
    };
  }

  if (!invite.active) {
    return {
      ok: false,
      error: 'This Student ID is currently paused or revoked by Super Admin.',
    };
  }

  const passwordMatches = await verifyPasswordHash('vip', password, invite.passwordHash);
  if (!passwordMatches) {
    return { ok: false, error: 'Incorrect password for this Student ID.' };
  }

  // Ensure student profile & leaderboard entry exist cleanly under immutable UID (invite.id)
  const uid = invite.id;
  let remoteStudent: StudentProfile | null = null;
  let remoteLb: LeaderboardEntry | null = null;

  if (remoteLoginReachable) {
    try {
      const studentSnap = await raceWithWriteTimeout(getDoc(doc(db, 'students', uid)), 1500);
      if (studentSnap.exists()) {
        remoteStudent = studentSnap.data() as StudentProfile;
      }
      const lbSnap = await raceWithWriteTimeout(getDoc(doc(db, 'leaderboard', uid)), 1500);
      if (lbSnap.exists()) {
        remoteLb = lbSnap.data() as LeaderboardEntry;
      }
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    }
  }

  const remoteResetApplied =
    Boolean(remoteStudent) &&
    shouldApplyRemoteAccountReset(uid, remoteStudent?.lastResetAtMs);
  if (remoteResetApplied && remoteStudent?.lastResetAtMs) {
    await applyLocalStudentAccountReset(uid, remoteStudent.lastResetAtMs);
  }

  const localStudent = remoteResetApplied ? null : (localDbBefore.students[uid] ?? null);
  const remoteHasNewerReset =
    (remoteStudent?.lastResetAtMs ?? 0) > (localStudent?.lastResetAtMs ?? 0);
  const effectiveProfileBase =
    !remoteHasNewerReset &&
    localStudent &&
    extractCreatedOrUpdatedMs(localStudent.updatedAt) >= extractCreatedOrUpdatedMs(remoteStudent?.updatedAt)
      ? localStudent
      : remoteStudent ?? localStudent;

  if (effectiveProfileBase) {
    const inviteUpdatedMs = extractCreatedOrUpdatedMs(invite.updatedAt);
    const profileUpdatedMs = extractCreatedOrUpdatedMs(effectiveProfileBase.updatedAt);
    const preferInviteDisplay = inviteUpdatedMs > profileUpdatedMs;
    const effectiveName = (
      preferInviteDisplay
        ? invite.displayName || effectiveProfileBase.displayName
        : effectiveProfileBase.displayName || invite.displayName
    ).slice(0, 80);
    const effectivePost = (
      preferInviteDisplay
        ? invite.targetPost || effectiveProfileBase.targetPost
        : effectiveProfileBase.targetPost || invite.targetPost
    ).slice(0, 80);
    const syncedStudent: StudentProfile = {
      ...effectiveProfileBase,
      uid,
      loginId: cleanLoginId,
      displayName: effectiveName,
      targetPost: effectivePost,
      slotNumber: invite.slotNumber,
      updatedAt: Date.now(),
    };

    const needsStudentSync =
      effectiveProfileBase.loginId !== cleanLoginId ||
      effectiveProfileBase.displayName !== effectiveName ||
      effectiveProfileBase.targetPost !== effectivePost ||
      effectiveProfileBase.slotNumber !== invite.slotNumber;

    if (needsStudentSync) {
      await executeWriteWithLocalFallback({
        tryRemote: async () => {
          await updateDoc(doc(db, 'students', uid), {
            loginId: cleanLoginId,
            displayName: effectiveName,
            targetPost: effectivePost,
            slotNumber: invite.slotNumber,
            updatedAt: serverTimestamp(),
          });
          if (remoteLb) {
            await updateDoc(doc(db, 'leaderboard', uid), {
              displayName: effectiveName,
              targetPost: effectivePost,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          } else {
            await setDoc(doc(db, 'leaderboard', uid), {
              uid,
              displayName: effectiveName,
              targetPost: effectivePost,
              cohortId: 'ssc_cgl_vip',
              totalXp: 0,
              testsAttempted: 0,
              bestScore: 0,
              avgAccuracy: 0,
              totalTimeSec: 0,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        },
        applyLocal: () => {
          mutateLocalDb((draft) => {
            draft.students[uid] = syncedStudent;
            const prevLb = draft.leaderboard[uid] ?? remoteLb;
            draft.leaderboard[uid] = {
              uid,
              displayName: effectiveName,
              targetPost: effectivePost,
              cohortId: 'ssc_cgl_vip',
              totalXp: prevLb?.totalXp ?? 0,
              testsAttempted: prevLb?.testsAttempted ?? 0,
              bestScore: prevLb?.bestScore ?? 0,
              avgAccuracy: prevLb?.avgAccuracy ?? 0,
              totalTimeSec: prevLb?.totalTimeSec ?? 0,
              updatedAt: Date.now(),
            };
          });
        },
        op: { entity: 'student', docId: uid },
      });
    } else {
      mutateLocalDb((draft) => {
        draft.vipInvites[invite.id] = invite;
        draft.students[uid] = syncedStudent;
        if (remoteLb && (remoteResetApplied || remoteHasNewerReset || !draft.leaderboard[uid])) {
          draft.leaderboard[uid] = remoteLb;
        }
      });
    }

    return { ok: true, student: syncedStudent };
  }

  const nowMs = Date.now();
  const profilePayloadLocal: StudentProfile = {
    uid,
    loginId: cleanLoginId,
    displayName: invite.displayName.slice(0, 80),
    targetPost: invite.targetPost.slice(0, 80),
    slotNumber: invite.slotNumber,
    cohortId: 'ssc_cgl_vip',
    createdAt: nowMs,
    updatedAt: nowMs,
  };
  const lbPayloadLocal: LeaderboardEntry = {
    uid,
    displayName: invite.displayName.slice(0, 80),
    targetPost: invite.targetPost.slice(0, 80),
    cohortId: 'ssc_cgl_vip',
    totalXp: 0,
    testsAttempted: 0,
    bestScore: 0,
    avgAccuracy: 0,
    totalTimeSec: 0,
    updatedAt: nowMs,
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      const batch = writeBatch(db);
      batch.set(doc(db, 'students', uid), {
        ...profilePayloadLocal,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'leaderboard', uid), {
        ...lbPayloadLocal,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      mutateLocalDb((draft) => {
        draft.vipInvites[invite.id] = invite;
        draft.students[uid] = profilePayloadLocal;
        draft.leaderboard[uid] = lbPayloadLocal;
      });
    },
    applyLocal: () => {
      mutateLocalDb((draft) => {
        draft.vipInvites[invite.id] = invite;
        draft.students[uid] = profilePayloadLocal;
        draft.leaderboard[uid] = lbPayloadLocal;
      });
    },
    op: { entity: 'student', docId: uid },
  });

  return { ok: true, student: profilePayloadLocal };
}

export async function restoreStudentSession(
  uid: string,
  options?: { expectedLoginId?: string; sessionIssuedAtMs?: number }
): Promise<{ ok: boolean; student?: StudentProfile; invalidatedReason?: string }> {
  const localDb = readLocalDb();
  const localInvite = localDb.vipInvites[uid];
  const localStudent = localDb.students[uid];
  if (localDb.deletedIds.vipInvites.includes(uid)) {
    return { ok: false, invalidatedReason: 'account_removed' };
  }

  const validateInviteEpoch = (invite: Omit<VipInvite, 'id'> | undefined): { ok: boolean; reason?: string } => {
    if (!invite || !invite.active) return { ok: false, reason: 'inactive_or_missing' };
    if (
      options?.expectedLoginId &&
      !isLoginIdCanonicalMatch(options.expectedLoginId, invite.loginId)
    ) {
      return { ok: false, reason: 'login_id_replaced' };
    }
    if (
      typeof options?.sessionIssuedAtMs === 'number' &&
      !isSessionValidForCredentialEpoch({
        sessionIssuedAtMs: options.sessionIssuedAtMs,
        credentialUpdatedAtMs: invite.credentialUpdatedAtMs,
      })
    ) {
      return { ok: false, reason: 'credentials_rotated' };
    }
    return { ok: true };
  };

  try {
    const inviteSnap = await getDoc(doc(db, 'vipInvites', uid));
    const invite = inviteSnap.exists()
      ? (inviteSnap.data() as Omit<VipInvite, 'id'>)
      : localInvite;
    const epochCheck = validateInviteEpoch(invite);
    if (!epochCheck.ok) {
      return { ok: false, invalidatedReason: epochCheck.reason };
    }
    const studentSnap = await getDoc(doc(db, 'students', uid));
    if (studentSnap.exists()) {
      const remote = studentSnap.data() as StudentProfile;
      const remoteResetApplied = shouldApplyRemoteAccountReset(uid, remote.lastResetAtMs);
      if (remoteResetApplied && remote.lastResetAtMs) {
        await applyLocalStudentAccountReset(uid, remote.lastResetAtMs);
      }
      const remoteHasNewerReset =
        (remote.lastResetAtMs ?? 0) > (localStudent?.lastResetAtMs ?? 0);
      if (
        !remoteResetApplied &&
        !remoteHasNewerReset &&
        localStudent &&
        extractCreatedOrUpdatedMs(localStudent.updatedAt) > extractCreatedOrUpdatedMs(remote.updatedAt)
      ) {
        return { ok: true, student: { ...localStudent, loginId: invite!.loginId } };
      }
      return { ok: true, student: { ...remote, loginId: invite!.loginId } };
    }
    if (localStudent) return { ok: true, student: { ...localStudent, loginId: invite!.loginId } };
    return { ok: false };
  } catch {
    const epochCheck = validateInviteEpoch(localInvite);
    if (epochCheck.ok && localStudent) {
      return { ok: true, student: { ...localStudent, loginId: localInvite!.loginId } };
    }
    return { ok: false, invalidatedReason: epochCheck.reason };
  }
}

export async function updateStudentOwnProfile(
  uid: string,
  input: {
    displayName: string;
    targetPost: string;
    targetYear?: string;
    city?: string;
    bio?: string;
    avatarDataUrl?: string | null;
    optInPaper2Jso?: boolean;
    optInPaper3Aao?: boolean;
  }
): Promise<StudentProfile> {
  const cleanName = input.displayName.trim().slice(0, 80);
  const cleanPost = input.targetPost.trim().slice(0, 80);
  if (!cleanName) {
    throw new DomainValidationError('Name cannot be empty.');
  }
  if (!cleanPost) {
    throw new DomainValidationError('Target position cannot be empty.');
  }

  const cleanYear = (input.targetYear ?? '').trim().slice(0, 20);
  const cleanCity = (input.city ?? '').trim().slice(0, 60);
  const cleanBio = (input.bio ?? '').trim().slice(0, 240);
  const hasAvatarUpdate = input.avatarDataUrl !== undefined;
  const nextAvatar =
    input.avatarDataUrl === null
      ? ''
      : isValidAvatarDataUrl(input.avatarDataUrl)
        ? input.avatarDataUrl.trim()
        : undefined;

  let baseStudent: StudentProfile | null = readLocalDb().students[uid] ?? null;
  if (!baseStudent && !isFirestoreQuotaExceeded()) {
    try {
      const snap = await getDoc(doc(db, 'students', uid));
      if (snap.exists()) baseStudent = snap.data() as StudentProfile;
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    }
  }
  if (!baseStudent) {
    throw new DomainValidationError('Student profile record not found.');
  }

  const updatedLocal: StudentProfile = {
    ...baseStudent,
    displayName: cleanName,
    targetPost: cleanPost,
    ...(cleanYear || baseStudent.targetYear !== undefined ? { targetYear: cleanYear } : {}),
    ...(cleanCity || baseStudent.city !== undefined ? { city: cleanCity } : {}),
    ...(cleanBio || baseStudent.bio !== undefined ? { bio: cleanBio } : {}),
    ...(input.optInPaper2Jso !== undefined ? { optInPaper2Jso: Boolean(input.optInPaper2Jso) } : {}),
    ...(input.optInPaper3Aao !== undefined ? { optInPaper3Aao: Boolean(input.optInPaper3Aao) } : {}),
    ...(hasAvatarUpdate
      ? { avatarDataUrl: nextAvatar ?? '' }
      : baseStudent.avatarDataUrl
        ? { avatarDataUrl: baseStudent.avatarDataUrl }
        : {}),
    updatedAt: Date.now(),
  };

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      draft.students[uid] = updatedLocal;
      if (draft.leaderboard[uid]) {
        draft.leaderboard[uid] = {
          ...draft.leaderboard[uid],
          displayName: cleanName,
          targetPost: cleanPost,
          updatedAt: Date.now(),
        };
      }
      if (draft.vipInvites[uid]) {
        draft.vipInvites[uid] = {
          ...draft.vipInvites[uid],
          displayName: cleanName,
          targetPost: cleanPost,
          updatedAt: Date.now(),
        };
      }
    });
    return updatedLocal;
  };

  return executeWriteWithLocalFallback({
    tryRemote: async () => {
      const studentRef = doc(db, 'students', uid);
      const snap = await getDoc(studentRef);
      if (!snap.exists()) {
        return applyLocal();
      }
      const baseUpdate: Record<string, unknown> = {
        displayName: cleanName,
        targetPost: cleanPost,
        updatedAt: serverTimestamp(),
      };
      const existingData = snap.data() as StudentProfile;
      if (cleanYear || existingData.targetYear !== undefined) baseUpdate.targetYear = cleanYear;
      if (cleanCity || existingData.city !== undefined) baseUpdate.city = cleanCity;
      if (cleanBio || existingData.bio !== undefined) baseUpdate.bio = cleanBio;
      if (input.optInPaper2Jso !== undefined) baseUpdate.optInPaper2Jso = Boolean(input.optInPaper2Jso);
      if (input.optInPaper3Aao !== undefined) baseUpdate.optInPaper3Aao = Boolean(input.optInPaper3Aao);
      if (hasAvatarUpdate && nextAvatar !== undefined) {
        baseUpdate.avatarDataUrl = nextAvatar;
      }

      await updateDoc(studentRef, baseUpdate).catch(async () => {
        await updateDoc(studentRef, {
          displayName: cleanName,
          targetPost: cleanPost,
          updatedAt: serverTimestamp(),
        });
      });

      const lbSnap = await getDoc(doc(db, 'leaderboard', uid));
      if (lbSnap.exists()) {
        await updateDoc(doc(db, 'leaderboard', uid), {
          displayName: cleanName,
          targetPost: cleanPost,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }

      const invSnap = await getDoc(doc(db, 'vipInvites', uid));
      if (invSnap.exists()) {
        await updateDoc(doc(db, 'vipInvites', uid), {
          displayName: cleanName,
          targetPost: cleanPost,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }

      const refreshed = await getDoc(studentRef);
      const remoteDoc = refreshed.data() as StudentProfile;
      mutateLocalDb((draft) => {
        draft.students[uid] = remoteDoc;
      });
      return remoteDoc;
    },
    applyLocal,
    op: { entity: 'student', docId: uid },
  });
}

export async function updateStudentGamificationState(
  uid: string,
  patch: {
    targetPost?: string;
    physicalChecklist?: PhysicalChecklistState;
    syllabusMastery?: Record<string, TopicMasteryEntry>;
  }
): Promise<StudentProfile> {
  let baseStudent: StudentProfile | null = readLocalDb().students[uid] ?? null;
  if (!baseStudent && !isFirestoreQuotaExceeded()) {
    try {
      const snap = await getDoc(doc(db, 'students', uid));
      if (snap.exists()) baseStudent = snap.data() as StudentProfile;
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    }
  }
  if (!baseStudent) {
    throw new DomainValidationError('Student profile record not found.');
  }

  const cleanPost = patch.targetPost?.trim().slice(0, 80);
  const updatedLocal: StudentProfile = {
    ...baseStudent,
    ...(cleanPost ? { targetPost: cleanPost } : {}),
    ...(patch.physicalChecklist
      ? {
          physicalChecklist: {
            height: Boolean(patch.physicalChecklist.height),
            walking: Boolean(patch.physicalChecklist.walking),
            cycling: Boolean(patch.physicalChecklist.cycling),
          },
        }
      : {}),
    ...(patch.syllabusMastery ? { syllabusMastery: patch.syllabusMastery } : {}),
    updatedAt: Date.now(),
  };

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      draft.students[uid] = updatedLocal;
      if (cleanPost && draft.leaderboard[uid]) {
        draft.leaderboard[uid] = {
          ...draft.leaderboard[uid],
          targetPost: cleanPost,
          updatedAt: Date.now(),
        };
      }
      if (cleanPost && draft.vipInvites[uid]) {
        draft.vipInvites[uid] = {
          ...draft.vipInvites[uid],
          targetPost: cleanPost,
          updatedAt: Date.now(),
        };
      }
    });
    return updatedLocal;
  };

  return executeWriteWithLocalFallback({
    tryRemote: async () => {
      const studentRef = doc(db, 'students', uid);
      const snap = await getDoc(studentRef);
      if (!snap.exists()) return applyLocal();

      const updatePayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (cleanPost) updatePayload.targetPost = cleanPost;
      if (updatedLocal.physicalChecklist) {
        updatePayload.physicalChecklist = updatedLocal.physicalChecklist;
      }
      if (patch.syllabusMastery) updatePayload.syllabusMastery = patch.syllabusMastery;

      await updateDoc(studentRef, updatePayload);
      if (cleanPost) {
        const lbSnap = await getDoc(doc(db, 'leaderboard', uid));
        if (lbSnap.exists()) {
          await updateDoc(doc(db, 'leaderboard', uid), {
            targetPost: cleanPost,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
        const invSnap = await getDoc(doc(db, 'vipInvites', uid));
        if (invSnap.exists()) {
          await updateDoc(doc(db, 'vipInvites', uid), {
            targetPost: cleanPost,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
      }
      const refreshed = await getDoc(studentRef);
      const remoteDoc = refreshed.data() as StudentProfile;
      mutateLocalDb((draft) => {
        draft.students[uid] = remoteDoc;
      });
      return remoteDoc;
    },
    applyLocal,
    op: { entity: 'student', docId: uid },
  });
}

export async function ensureAdminStudentPreviewProfile(
  uid: string,
  loginId: string
): Promise<StudentProfile> {
  const localExisting = readLocalDb().students[uid];
  const cleanLoginId = (loginId.trim().toLowerCase() || 'admin').slice(0, 120);
  const safeLoginId = cleanLoginId.length >= 2 ? cleanLoginId : 'admin_preview';
  const nowMs = Date.now();
  const profilePayloadLocal: StudentProfile = localExisting ?? {
    uid,
    loginId: safeLoginId,
    displayName: 'Admin Preview',
    targetPost: 'ASO in MEA',
    slotNumber: 1,
    cohortId: 'ssc_cgl_vip',
    createdAt: nowMs,
    updatedAt: nowMs,
  };

  // Never pollute remote Firestore or real cohort leaderboard with Admin preview profiles
  mutateLocalDb((draft) => {
    draft.students[uid] = profilePayloadLocal;
    delete draft.leaderboard[uid];
  });
  return profilePayloadLocal;
}

// --- Scoring Config ---

export function subscribeScoringConfig(onChange: (cfg: ScoringConfig) => void): Unsubscribe {
  const path = 'settings/scoring';
  let latestRemote: ScoringConfig | null = null;

  const emit = () => {
    const localCfg = readLocalDb().scoring;
    if (localCfg && latestRemote) {
      const localMs = extractCreatedOrUpdatedMs(localCfg.updatedAt);
      const remoteMs = extractCreatedOrUpdatedMs(latestRemote.updatedAt);
      onChange({
        ...DEFAULT_SCORING_CONFIG,
        ...(localMs >= remoteMs ? localCfg : latestRemote),
      });
      return;
    }
    onChange({
      ...DEFAULT_SCORING_CONFIG,
      ...(localCfg ?? latestRemote ?? {}),
    });
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const unsubRemote = onSnapshot(
    doc(db, 'settings', 'scoring'),
    (snap) => {
      latestRemote = snap.exists() ? (snap.data() as ScoringConfig) : null;
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.GET, path);
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export async function saveScoringConfig(config: ScoringConfig): Promise<void> {
  const normalized: ScoringConfig = {
    pointsPerCorrect: Number(config.pointsPerCorrect),
    negativeMarks: Number(config.negativeMarks),
    xpAttemptBase: Number(config.xpAttemptBase),
    xpPerCorrect: Number(config.xpPerCorrect),
    xpAccuracyThreshold: Number(config.xpAccuracyThreshold),
    xpAccuracyBonus: Number(config.xpAccuracyBonus),
    updatedAt: Date.now(),
  };

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      draft.scoring = normalized;
    });
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      await setDoc(doc(db, 'settings', 'scoring'), {
        pointsPerCorrect: normalized.pointsPerCorrect,
        negativeMarks: normalized.negativeMarks,
        xpAttemptBase: normalized.xpAttemptBase,
        xpPerCorrect: normalized.xpPerCorrect,
        xpAccuracyThreshold: normalized.xpAccuracyThreshold,
        xpAccuracyBonus: normalized.xpAccuracyBonus,
        updatedAt: serverTimestamp(),
      });
      applyLocal();
    },
    applyLocal,
    op: { entity: 'scoring', docId: 'scoring' },
  });
}

// --- Platform Config (Dynamic Settings Manager) ---

export function subscribePlatformConfig(onChange: (cfg: PlatformConfig) => void): Unsubscribe {
  let latestRemote: Partial<PlatformConfig> | null = null;

  const emit = () => {
    const localCfg = readLocalDb().platformConfig;
    let resolved: PlatformConfig;
    if (localCfg && latestRemote) {
      const localMs = extractCreatedOrUpdatedMs(localCfg.updatedAtMs);
      const remoteMs = extractCreatedOrUpdatedMs(latestRemote.updatedAtMs);
      resolved = normalizePlatformConfig(localMs >= remoteMs ? localCfg : latestRemote);
    } else {
      resolved = normalizePlatformConfig(localCfg ?? latestRemote ?? DEFAULT_PLATFORM_CONFIG);
    }
    setBuiltInContentSuppression({
      disableQuestionBank: resolved.disableBuiltInQuestionBank,
      disableMockTests: resolved.disableBuiltInMockTests,
    });
    onChange(resolved);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const unsubRemote = onSnapshot(
    doc(db, 'settings', 'platformConfig'),
    (snap) => {
      latestRemote = snap.exists() ? (snap.data() as Partial<PlatformConfig>) : null;
      emit();
    },
    () => {
      // Prod rules before DRAFT_firestore.rules deploy restrict settings/platformConfig; local/IDB store remains active.
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export async function savePlatformConfig(
  config: Partial<PlatformConfig>
): Promise<{ savedLocally: boolean; remoteSynced: boolean }> {
  const normalized = normalizePlatformConfig({
    ...readLocalDb().platformConfig,
    ...config,
    updatedAtMs: Date.now(),
  });

  setBuiltInContentSuppression({
    disableQuestionBank: normalized.disableBuiltInQuestionBank,
    disableMockTests: normalized.disableBuiltInMockTests,
  });

  mutateLocalDb((draft) => {
    draft.platformConfig = normalized;
  });

  if (isFirestoreQuotaExceeded()) {
    mutateLocalDb((draft) => {
      queuePendingSyncOp(draft, { entity: 'platformConfig', docId: 'platformConfig' });
    });
    return { savedLocally: true, remoteSynced: false };
  }

  try {
    await raceWithWriteTimeout(
      setDoc(doc(db, 'settings', 'platformConfig'), {
        ...normalized,
        updatedAt: serverTimestamp(),
      })
    );
    return { savedLocally: true, remoteSynced: true };
  } catch (err) {
    const cls = classifySyncFailure(err);
    // If prod rules have not yet added settings/platformConfig, keep saved cleanly in local/IDB without poisoning sync queue.
    if (cls.code.toLowerCase().includes('permission-denied')) {
      return { savedLocally: true, remoteSynced: false };
    }
    if (cls.kind === 'transient') {
      if (cls.quotaBlocked) markFirestoreQuotaExceeded(err);
      mutateLocalDb((draft) => {
        queuePendingSyncOp(draft, { entity: 'platformConfig', docId: 'platformConfig' });
      });
      return { savedLocally: true, remoteSynced: false };
    }
    throw err;
  }
}

// --- VIP Invites (5 Fixed Slots) ---

export function subscribeVipInvites(onChange: (invites: VipInvite[]) => void): Unsubscribe {
  const path = 'vipInvites';
  let latestRemote: VipInvite[] = [];

  const emit = () => {
    const localDb = readLocalDb();
    const merged = mergeByIdWithTombstones({
      remoteItems: latestRemote,
      localItems: Object.values(localDb.vipInvites).map((i) => sanitizeVipInviteForStorage(i)),
      deletedIds: localDb.deletedIds.vipInvites,
      getId: (inv) => inv.id,
    }).sort((a, b) => a.slotNumber - b.slotNumber);
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = query(
    collection(db, 'vipInvites'),
    where('slotNumber', '>=', 1),
    where('slotNumber', '<=', 5)
  );
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = snap.docs.map((d) =>
        mapRemoteVipInvite(d.id, d.data() as Record<string, unknown>)
      );
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, path);
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export function subscribeStudentInvite(
  uid: string,
  onChange: (invite: VipInvite | null) => void
): Unsubscribe {
  const cleanUid = uid.trim();
  let latestRemote: VipInvite | null = null;
  let remoteResolved = false;

  const emit = () => {
    const localDb = readLocalDb();
    if (localDb.deletedIds.vipInvites.includes(cleanUid)) {
      onChange(null);
      return;
    }
    const localInv = localDb.vipInvites[cleanUid]
      ? sanitizeVipInviteForStorage(localDb.vipInvites[cleanUid])
      : null;
    if (remoteResolved) {
      if (!latestRemote && !localInv) {
        onChange(null);
        return;
      }
      const remoteUpdatedMs = latestRemote ? extractCreatedOrUpdatedMs(latestRemote.updatedAt) : 0;
      const localUpdatedMs = localInv ? extractCreatedOrUpdatedMs(localInv.updatedAt) : 0;
      if (latestRemote && (!localInv || remoteUpdatedMs >= localUpdatedMs)) {
        onChange(latestRemote);
        return;
      }
    }
    onChange(localInv ?? latestRemote);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const unsubRemote = onSnapshot(
    doc(db, 'vipInvites', cleanUid),
    (snap) => {
      remoteResolved = true;
      latestRemote = snap.exists()
        ? mapRemoteVipInvite(snap.id, snap.data() as Record<string, unknown>)
        : null;
      emit();
    },
    () => {
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

async function listMergedVipInvites(): Promise<VipInvite[]> {
  let remoteItems: VipInvite[] = [];
  if (!isFirestoreQuotaExceeded()) {
    try {
      const allSnap = await getDocs(
        query(collection(db, 'vipInvites'), where('slotNumber', '>=', 1), where('slotNumber', '<=', 5))
      );
      remoteItems = allSnap.docs.map((d) =>
        mapRemoteVipInvite(d.id, d.data() as Record<string, unknown>)
      );
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    }
  }
  const localDb = readLocalDb();
  return mergeByIdWithTombstones({
    remoteItems,
    localItems: Object.values(localDb.vipInvites).map((i) => sanitizeVipInviteForStorage(i)),
    deletedIds: localDb.deletedIds.vipInvites,
    getId: (inv) => inv.id,
  });
}

export async function upsertVipInvite(input: {
  loginId: string;
  displayName: string;
  targetPost: string;
  slotNumber: number;
  active: boolean;
  password?: string;
}): Promise<void> {
  const cleanLoginId = input.loginId.trim().toLowerCase().slice(0, 120);
  if (cleanLoginId.length < 2) {
    throw new DomainValidationError('Student Login ID must be at least 2 characters.');
  }
  const key = loginIdToKey(cleanLoginId);
  const localExisting = readLocalDb().vipInvites[key] ?? null;
  let remoteExisting: VipInvite | null = null;
  if (!isFirestoreQuotaExceeded()) {
    try {
      const existing = await getDoc(doc(db, 'vipInvites', key));
      if (existing.exists()) {
        remoteExisting = mapRemoteVipInvite(existing.id, existing.data() as Record<string, unknown>);
      }
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    }
  }

  const existingData = localExisting ?? remoteExisting;
  const nowMs = Date.now();
  const safeSlot = Math.min(5, Math.max(1, Math.round(input.slotNumber)));
  const cleanName = input.displayName.trim().slice(0, 80);
  const cleanPost = input.targetPost.trim().slice(0, 80);

  let nextHash: string;
  const trimmedPwd = input.password?.trim().slice(0, 120) ?? '';
  if (existingData) {
    nextHash =
      trimmedPwd.length > 0
        ? await hashPasswordSecure('vip', trimmedPwd)
        : existingData.passwordHash;
  } else {
    if (trimmedPwd.length < 4) {
      throw new DomainValidationError(
        'Please set a personal password (at least 4 characters) for this new Student ID.'
      );
    }
    nextHash = await hashPasswordSecure('vip', trimmedPwd);
  }

  const inviteDoc: VipInvite = {
    id: key,
    loginId: cleanLoginId,
    displayName: cleanName,
    targetPost: cleanPost,
    slotNumber: safeSlot,
    active: Boolean(input.active),
    passwordHash: nextHash,
    createdAt: existingData?.createdAt ?? nowMs,
    updatedAt: nowMs,
  };

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      draft.deletedIds.vipInvites = removeTombstone(draft.deletedIds.vipInvites, key);
      draft.vipInvites[key] = inviteDoc;
    });
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      if (remoteExisting) {
        await updateDoc(doc(db, 'vipInvites', key), {
          loginId: cleanLoginId,
          displayName: cleanName,
          targetPost: cleanPost,
          slotNumber: safeSlot,
          active: Boolean(input.active),
          passwordHash: nextHash,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'vipInvites', key), {
          loginId: cleanLoginId,
          displayName: cleanName,
          targetPost: cleanPost,
          slotNumber: safeSlot,
          active: Boolean(input.active),
          passwordHash: nextHash,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      applyLocal();
    },
    applyLocal,
    op: { entity: 'vipInvite', docId: key },
  });
  void syncStudentAuthRosterToGateway();
}

export async function syncStudentAuthRosterToGateway(): Promise<void> {
  try {
    const merged = await listMergedVipInvites();
    await repositorySyncService.syncGatewayStudentAuthRoster(merged);
  } catch {
    // Non-fatal in offline/static mode
  }
}

export async function createNewVipUser(input: {
  loginId: string;
  displayName: string;
  targetPost: string;
  slotNumber: number;
  active: boolean;
  password: string;
}): Promise<{ id: string }> {
  const cleanLoginId = input.loginId.trim().toLowerCase().slice(0, 120);
  if (cleanLoginId.length < 2) {
    throw new DomainValidationError('Student Login ID must be at least 2 characters.');
  }
  const rawPassword = input.password.trim();
  if (rawPassword.length < 4) {
    throw new DomainValidationError('Personal password must be at least 4 characters for a new user.');
  }
  const cleanName = input.displayName.trim().slice(0, 80);
  if (!cleanName) {
    throw new DomainValidationError('Student full name is required.');
  }

  const key = loginIdToKey(cleanLoginId);
  const mergedInvites = await listMergedVipInvites();
  const conflict = mergedInvites.find(
    (inv) => inv.id === key || inv.loginId?.trim().toLowerCase() === cleanLoginId
  );
  if (conflict) {
    throw new DomainValidationError(
      `Login ID "${cleanLoginId}" already exists. Click "Edit" on that user row to update them.`
    );
  }
  if (mergedInvites.length >= 5) {
    throw new DomainValidationError('All 5 VIP cohort slots are full. Edit or remove an existing user.');
  }

  const passwordHash = await hashPasswordSecure('vip', rawPassword);
  const cleanPost = (input.targetPost.trim() || 'ASO in MEA').slice(0, 80);
  const safeSlot = Math.min(5, Math.max(1, Math.round(input.slotNumber)));
  const nowMs = Date.now();
  const localInvite: VipInvite = {
    id: key,
    loginId: cleanLoginId,
    displayName: cleanName,
    targetPost: cleanPost,
    slotNumber: safeSlot,
    active: Boolean(input.active),
    passwordHash,
    credentialUpdatedAtMs: nowMs,
    createdAt: nowMs,
    updatedAt: nowMs,
  };

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      draft.deletedIds.vipInvites = removeTombstone(draft.deletedIds.vipInvites, key);
      draft.vipInvites[key] = localInvite;
    });
    return { id: key };
  };

  const created = await executeWriteWithLocalFallback({
    tryRemote: async () => {
      await setDoc(doc(db, 'vipInvites', key), {
        loginId: cleanLoginId,
        displayName: cleanName,
        targetPost: cleanPost,
        slotNumber: safeSlot,
        active: Boolean(input.active),
        passwordHash,
        credentialUpdatedAtMs: nowMs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return applyLocal();
    },
    applyLocal,
    op: { entity: 'vipInvite', docId: key },
  });
  void syncStudentAuthRosterToGateway();
  return created;
}

export async function updateVipUser(
  inviteId: string,
  input: {
    loginId: string;
    displayName: string;
    targetPost: string;
    slotNumber: number;
    active: boolean;
    password?: string;
  }
): Promise<{ sessionsRevoked: boolean; legacyPlaintextRemoved: boolean }> {
  const cleanLoginId = input.loginId.trim().toLowerCase().slice(0, 120);
  if (cleanLoginId.length < 2) {
    throw new DomainValidationError('Student Login ID must be at least 2 characters.');
  }
  const cleanName = input.displayName.trim().slice(0, 80);
  if (!cleanName) {
    throw new DomainValidationError('Student full name is required.');
  }
  const cleanPost = (input.targetPost.trim() || 'ASO in MEA').slice(0, 80);
  const safeSlot = Math.min(5, Math.max(1, Math.round(input.slotNumber)));
  const rawPassword = input.password?.trim() ?? '';
  if (rawPassword.length > 0 && rawPassword.length < 4) {
    throw new DomainValidationError('New password must be at least 4 characters (or leave blank to keep existing).');
  }

  const mergedInvites = await listMergedVipInvites();
  const existingData =
    mergedInvites.find((inv) => inv.id === inviteId) ?? readLocalDb().vipInvites[inviteId];
  if (!existingData) {
    throw new DomainValidationError('Selected VIP user no longer exists.');
  }

  const conflict = mergedInvites.find(
    (inv) => inv.id !== inviteId && inv.loginId?.trim().toLowerCase() === cleanLoginId
  );
  if (conflict) {
    throw new DomainValidationError(`Another user already uses Login ID "${cleanLoginId}".`);
  }

  const passwordChanged = rawPassword.length >= 4;
  const loginIdChanged = existingData.loginId.trim().toLowerCase() !== cleanLoginId;
  const deactivated = existingData.active && !input.active;
  const credentialsRotated = passwordChanged || loginIdChanged || deactivated;
  const nextHash = passwordChanged
    ? await hashPasswordSecure('vip', rawPassword)
    : existingData.passwordHash;
  const nowMs = Date.now();
  const nextCredentialUpdatedAtMs = credentialsRotated
    ? nowMs
    : existingData.credentialUpdatedAtMs ?? nowMs;

  const applyLocal = (clearedLegacyPlaintext = false) => {
    mutateLocalDb((draft) => {
      draft.deletedIds.vipInvites = removeTombstone(draft.deletedIds.vipInvites, inviteId);
      // Replace canonically: preserve immutable inviteId/uid, overwrite loginId & passwordHash, strip legacy plaintext flag
      const cleanedInvite: VipInvite = sanitizeVipInviteForStorage({
        ...existingData,
        id: inviteId,
        loginId: cleanLoginId,
        displayName: cleanName,
        targetPost: cleanPost,
        slotNumber: safeSlot,
        active: Boolean(input.active),
        passwordHash: nextHash,
        credentialUpdatedAtMs: nextCredentialUpdatedAtMs,
        legacyPlaintextDetected: clearedLegacyPlaintext
          ? false
          : existingData.legacyPlaintextDetected,
        updatedAt: nowMs,
      });
      if (clearedLegacyPlaintext) {
        delete cleanedInvite.legacyPlaintextDetected;
      }
      draft.vipInvites[inviteId] = cleanedInvite;

      // Remove any obsolete local lookup records carrying the old Login ID for this immutable UID
      if (draft.students[inviteId]) {
        draft.students[inviteId] = {
          ...draft.students[inviteId],
          uid: inviteId,
          loginId: cleanLoginId,
          displayName: cleanName,
          targetPost: cleanPost,
          slotNumber: safeSlot,
          updatedAt: nowMs,
        };
      }
      if (draft.leaderboard[inviteId]) {
        draft.leaderboard[inviteId] = {
          ...draft.leaderboard[inviteId],
          displayName: cleanName,
          targetPost: cleanPost,
          updatedAt: nowMs,
        };
      }
    });
  };

  let legacyPlaintextRemoved = false;

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      const invRef = doc(db, 'vipInvites', inviteId);
      const studentRef = doc(db, 'students', inviteId);
      const lbRef = doc(db, 'leaderboard', inviteId);
      const presenceRef = doc(db, 'presence', inviteId);
      const backupRef = doc(db, 'progressBackups', `backup_${inviteId}`);

      const [studentSnap, lbSnap, presenceSnap, backupSnap] = await Promise.all([
        getDoc(studentRef).catch(() => null),
        getDoc(lbRef).catch(() => null),
        getDoc(presenceRef).catch(() => null),
        getDoc(backupRef).catch(() => null),
      ]);

      const batch = writeBatch(db);
      // Physically strip deprecated currentPassword field on every canonical credential replacement
      batch.update(invRef, {
        loginId: cleanLoginId,
        displayName: cleanName,
        targetPost: cleanPost,
        slotNumber: safeSlot,
        active: Boolean(input.active),
        passwordHash: nextHash,
        credentialUpdatedAtMs: nextCredentialUpdatedAtMs,
        currentPassword: deleteField(),
        updatedAt: serverTimestamp(),
      });

      if (studentSnap?.exists()) {
        batch.update(studentRef, {
          loginId: cleanLoginId,
          displayName: cleanName,
          targetPost: cleanPost,
          slotNumber: safeSlot,
          updatedAt: serverTimestamp(),
        });
      }
      if (lbSnap?.exists()) {
        batch.update(lbRef, {
          displayName: cleanName,
          targetPost: cleanPost,
          updatedAt: serverTimestamp(),
        });
      }
      if (presenceSnap?.exists()) {
        batch.update(presenceRef, {
          loginId: cleanLoginId,
          displayName: cleanName,
          updatedAt: serverTimestamp(),
        });
      }
      if (backupSnap?.exists()) {
        batch.update(backupRef, {
          loginId: cleanLoginId,
          displayName: cleanName,
          targetPost: cleanPost,
          slotNumber: safeSlot,
          updatedAtMs: nowMs,
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      legacyPlaintextRemoved = true;
      applyLocal(true);
    },
    applyLocal: () => applyLocal(false),
    op: { entity: 'vipInvite', docId: inviteId },
  });

  // Immediately invalidate all existing gateway tokens & live WebSockets when credentials changed or user deactivated
  let sessionsRevoked = false;
  if (credentialsRotated) {
    const rev = await repositoryAuthService.revokeUserGatewaySessions(inviteId);
    sessionsRevoked = rev.ok;
  }
  void syncStudentAuthRosterToGateway();

  return { sessionsRevoked, legacyPlaintextRemoved };
}

/**
 * Authoritatively strips any legacy plaintext `currentPassword` field from all remote `vipInvites`
 * documents in Firestore and removes any stale local flags. Never logs or reads plaintext values.
 */
export async function purgeLegacyPlaintextFieldsFromFirestore(): Promise<{
  verifiedRemote: boolean;
  checked: number;
  purged: number;
  error?: string;
}> {
  if (isFirestoreQuotaExceeded() || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return {
      verifiedRemote: false,
      checked: 0,
      purged: 0,
      error: 'Cannot verify or purge Firestore credential fields while offline or quota-limited.',
    };
  }
  try {
    const snap = await getDocs(
      query(
        collection(db, 'vipInvites'),
        where('slotNumber', '>=', 1),
        where('slotNumber', '<=', 5)
      )
    );
    const batch = writeBatch(db);
    let purged = 0;
    for (const d of snap.docs) {
      const data = d.data() as Record<string, unknown>;
      if ('currentPassword' in data) {
        batch.update(d.ref, {
          currentPassword: deleteField(),
          updatedAt: serverTimestamp(),
        });
        purged += 1;
      }
    }
    if (purged > 0) {
      await batch.commit();
    }
    mutateLocalDb((draft) => {
      for (const [k, inv] of Object.entries(draft.vipInvites)) {
        const cleaned = sanitizeVipInviteForStorage(inv);
        delete cleaned.legacyPlaintextDetected;
        draft.vipInvites[k] = cleaned;
      }
    });
    return {
      verifiedRemote: true,
      checked: snap.size,
      purged,
    };
  } catch (err) {
    if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    return {
      verifiedRemote: false,
      checked: 0,
      purged: 0,
      error: err instanceof Error ? err.message : 'Failed to purge legacy plaintext fields from Firestore.',
    };
  }
}

export async function deleteVipInvite(inviteId: string): Promise<void> {
  const applyLocal = (remoteConfirmed = false) => {
    mutateLocalDb((draft) => {
      delete draft.vipInvites[inviteId];
      if (!remoteConfirmed) {
        draft.deletedIds.vipInvites = addTombstone(draft.deletedIds.vipInvites, inviteId);
      } else {
        draft.deletedIds.vipInvites = removeTombstone(draft.deletedIds.vipInvites, inviteId);
      }
    });
    removePendingOpsForTarget([`vipInvite:${inviteId}`]);
    // Clear any temporary local exam drafts belonging to this removed invite slot
    if (typeof localStorage !== 'undefined') {
      try {
        const keysToDelete: string[] = [];
        for (let i = 0; i < localStorage.length; i += 1) {
          const k = localStorage.key(i);
          if (!k) continue;
          if (
            k.startsWith(`getcgl_exam_draft_v1_${inviteId}_`) ||
            k.startsWith(`sankalp_exam_draft_${inviteId}_`) ||
            k === `getcgl_active_exam_v1_${inviteId}` ||
            k === `sankalp_active_exam_v1_${inviteId}`
          ) {
            keysToDelete.push(k);
          }
        }
        for (const k of keysToDelete) localStorage.removeItem(k);
      } catch {
        // ignore
      }
    }
  };

  // Revoke any active server gateway sessions & sockets for this UID immediately
  void repositoryAuthService.revokeUserGatewaySessions(inviteId);

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      // Delete invite + transient operational state (presence, proctor room, active drafts)
      // while strictly preserving permanent historical records (attempts, leaderboard, progressBackups, revisionVault).
      const batch = writeBatch(db);
      batch.delete(doc(db, 'vipInvites', inviteId));
      batch.delete(doc(db, 'presence', inviteId));
      batch.delete(doc(db, 'proctorRooms', inviteId));

      const [candsSnap, draftsSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'proctorRooms', inviteId, 'candidates'),
            where('sender', 'in', ['student', 'admin'])
          )
        ).catch(() => null),
        getDocs(
          query(collection(db, 'students', inviteId, 'testDrafts'), where('uid', '==', inviteId))
        ).catch(() => null),
      ]);
      if (candsSnap) {
        for (const c of candsSnap.docs) batch.delete(c.ref);
      }
      if (draftsSnap) {
        for (const d of draftsSnap.docs) batch.delete(d.ref);
      }

      await batch.commit();
      applyLocal(true);
    },
    applyLocal: () => applyLocal(false),
    op: { entity: 'vipInviteDelete', docId: inviteId },
  });
  void syncStudentAuthRosterToGateway();
}

// --- Leaderboard & Students ---

export function subscribeLeaderboard(onChange: (entries: LeaderboardEntry[]) => void): Unsubscribe {
  const path = 'leaderboard';
  let latestRemote: LeaderboardEntry[] = [];

  const emit = () => {
    const localDb = readLocalDb();
    const localByUid = localDb.leaderboard;
    const merged = mergeByIdWithTombstones({
      remoteItems: latestRemote,
      localItems: Object.values(localByUid),
      getId: (entry) => entry.uid,
    })
      .filter((entry) => isRealCohortStudentUid(entry.uid))
      .map((entry) => {
        const localMeta = localByUid[entry.uid];
        if (!localMeta) return entry;
        const canReuseWeighted =
          (localMeta.testsAttempted ?? 0) >= (entry.testsAttempted ?? 0);
        const canReuseBestMeta =
          canReuseWeighted || localMeta.bestScore === entry.bestScore;
        return {
          ...entry,
          ...(canReuseWeighted && typeof localMeta.accuracyCorrectTotal === 'number'
            ? { accuracyCorrectTotal: localMeta.accuracyCorrectTotal }
            : {}),
          ...(canReuseWeighted && typeof localMeta.accuracyAttemptedTotal === 'number'
            ? { accuracyAttemptedTotal: localMeta.accuracyAttemptedTotal }
            : {}),
          ...(canReuseBestMeta && typeof localMeta.bestScorePercent === 'number'
            ? { bestScorePercent: localMeta.bestScorePercent }
            : {}),
          ...(canReuseBestMeta && typeof localMeta.bestScoreMax === 'number'
            ? { bestScoreMax: localMeta.bestScoreMax }
            : {}),
        };
      });
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = query(collection(db, 'leaderboard'), where('cohortId', '==', 'ssc_cgl_vip'));
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = snap.docs.map((d) => d.data() as LeaderboardEntry);
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, path);
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export function subscribeCohortAvatarProfiles(
  onChange: (profiles: CohortAvatarProfile[]) => void
): Unsubscribe {
  const path = 'students';
  let latestRemote: StudentProfile[] = [];

  const emit = () => {
    const localDb = readLocalDb();
    const merged = mergeByIdWithTombstones({
      remoteItems: latestRemote,
      localItems: Object.values(localDb.students),
      getId: (s) => s.uid,
    })
      .filter((s) => isRealCohortStudentUid(s.uid))
      .map((s): CohortAvatarProfile => ({
        uid: s.uid,
        displayName: s.displayName,
        targetPost: s.targetPost,
        ...(typeof s.avatarDataUrl === 'string' && s.avatarDataUrl.trim().length > 0
          ? { avatarDataUrl: s.avatarDataUrl.trim() }
          : {}),
      }));
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = query(collection(db, 'students'), where('cohortId', '==', 'ssc_cgl_vip'));
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = snap.docs.map((d) => d.data() as StudentProfile);
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, path);
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export function subscribeStudentsAdmin(onChange: (students: StudentProfile[]) => void): Unsubscribe {
  const path = 'students';
  let latestRemote: StudentProfile[] = [];

  const emit = () => {
    const localDb = readLocalDb();
    const merged = mergeByIdWithTombstones({
      remoteItems: latestRemote,
      localItems: Object.values(localDb.students),
      getId: (s) => s.uid,
    }).filter((s) => isRealCohortStudentUid(s.uid));
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = query(collection(db, 'students'), where('cohortId', '==', 'ssc_cgl_vip'));
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = snap.docs.map((d) => d.data() as StudentProfile);
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, path);
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export function subscribeStudentProfile(
  uid: string,
  onChange: (student: StudentProfile | null) => void
): Unsubscribe {
  const cleanUid = uid.trim();
  if (!cleanUid) {
    onChange(null);
    return () => {};
  }
  const path = `students/${cleanUid}`;
  let latestRemote: StudentProfile | null = null;

  const emit = () => {
    const localDb = readLocalDb();
    const localProfile = localDb.students[cleanUid] ?? null;
    if (!latestRemote && !localProfile) {
      onChange(null);
      return;
    }
    if (latestRemote && !localProfile) {
      onChange(latestRemote);
      return;
    }
    if (!latestRemote && localProfile) {
      onChange(localProfile);
      return;
    }
    const remoteResetMs = latestRemote!.lastResetAtMs ?? 0;
    const localResetMs = localProfile!.lastResetAtMs ?? 0;
    if (remoteResetMs > localResetMs) {
      onChange(latestRemote!);
      return;
    }
    const remoteUpdated = extractCreatedOrUpdatedMs(latestRemote!.updatedAt);
    const localUpdated = extractCreatedOrUpdatedMs(localProfile!.updatedAt);
    onChange(remoteUpdated >= localUpdated ? latestRemote! : localProfile!);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const unsubRemote = onSnapshot(
    doc(db, 'students', cleanUid),
    (snap) => {
      latestRemote = snap.exists() ? (snap.data() as StudentProfile) : null;
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.GET, path);
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

// --- Questions ---

function mapNormalizedQuestions(docs: Array<{ id: string; raw: Record<string, unknown> }>): QuestionDoc[] {
  const out: QuestionDoc[] = [];
  for (const item of docs) {
    const normalized = normalizeQuestionDoc(item.raw, item.id);
    if (normalized) out.push(normalized);
  }
  return out;
}

function buildQuestionWritePayload(
  item: QuestionInput,
  adminUid: string,
  includeExtendedMeta: boolean
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    subject: item.subject,
    topic: item.topic.slice(0, 80) || 'General',
    difficulty: item.difficulty,
    source: item.source.slice(0, 64) || 'Manual',
    questionEn: item.questionEn.slice(0, 2000),
    optionsEn: item.optionsEn.map((o) => o.slice(0, 500)),
    correctIndex: item.correctIndex,
    createdBy: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const resolvedYearTag =
    item.yearTag || (item.metadata ? formatYearTagFromMetadata(item.metadata) : undefined);
  if (resolvedYearTag) payload.yearTag = resolvedYearTag.slice(0, 40);
  if (includeExtendedMeta && item.metadata) {
    payload.metadata = {
      exam: (item.metadata.exam || 'SSC CGL').slice(0, 40),
      year: (item.metadata.year || '2023').slice(0, 16),
      tier: (item.metadata.tier || 'Tier-1').slice(0, 24),
      shift: (item.metadata.shift || 'Shift-1').slice(0, 24),
    };
  }
  if (item.questionHi) payload.questionHi = item.questionHi.slice(0, 2000);
  if (item.optionsHi && item.optionsHi.length === 4) {
    payload.optionsHi = item.optionsHi.map((o) => o.slice(0, 500));
  }
  if (item.explanationEn) payload.explanationEn = item.explanationEn.slice(0, 3000);
  if (item.explanationHi) payload.explanationHi = item.explanationHi.slice(0, 3000);
  if (includeExtendedMeta && item.shortTrick) {
    payload.shortTrick = item.shortTrick.slice(0, 1500);
  }
  if (includeExtendedMeta) {
    if (item.subTopicId) payload.subTopicId = String(item.subTopicId).slice(0, 160);
    if (item.subTopicTitle) payload.subTopicTitle = String(item.subTopicTitle).slice(0, 120);
    if (item.examTier === 'tier1' || item.examTier === 'tier2') payload.examTier = item.examTier;
    if (item.stimulusGroupId) payload.stimulusGroupId = String(item.stimulusGroupId).slice(0, 80);
    if (typeof item.activeBlankNumber === 'number' && Number.isFinite(item.activeBlankNumber)) {
      payload.activeBlankNumber = Math.max(1, Math.min(50, Math.round(item.activeBlankNumber)));
    }
  }
  return payload;
}

export function getNormalizedStarterQuestions(): QuestionDoc[] {
  return STARTER_QUESTIONS.map((s) =>
    normalizeQuestionDoc(s as unknown as Record<string, unknown>, s.seedId)
  ).filter((q): q is QuestionDoc => q !== null);
}

function readCanonicalTagOverridesFromCache(): Record<
  string,
  {
    subjectId: string;
    subSectionId: string;
    microTopicId: string;
    verificationStatus?: QuestionDoc['verificationStatus'];
  }
> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem('getcgl_repo_cache_v1_private-data/v1/questions/canonical-tags.json');
    if (!raw) return {};
    const parsed = JSON.parse(raw) as {
      data?: {
        overrides?: Record<
          string,
          {
            subjectId: string;
            subSectionId: string;
            microTopicId: string;
            verificationStatus?: QuestionDoc['verificationStatus'];
          }
        >;
      };
    };
    return parsed?.data?.overrides && typeof parsed.data.overrides === 'object'
      ? parsed.data.overrides
      : {};
  } catch {
    return {};
  }
}

function applyCanonicalTagOverridesToQuestions(questions: QuestionDoc[]): QuestionDoc[] {
  const overrides = readCanonicalTagOverridesFromCache();
  const keys = Object.keys(overrides);
  if (keys.length === 0) return questions;
  return questions.map((q) => {
    const ov = overrides[q.id];
    if (!ov) return q;
    return {
      ...q,
      subjectId: ov.subjectId || q.subjectId,
      subSectionId: ov.subSectionId || q.subSectionId,
      microTopicId: ov.microTopicId || q.microTopicId,
      verificationStatus: ov.verificationStatus ?? q.verificationStatus,
    };
  });
}

export function subscribeQuestions(onChange: (questions: QuestionDoc[]) => void): Unsubscribe {
  const path = 'questions';
  const starterQuestions = [...getNormalizedStarterQuestions(), ...getAllStaticGkQuestionDocs()];
  let latestRemote: QuestionDoc[] = [];
  let remoteOverrides: Record<string, CorrectedQuestionOverrideDoc> = {};

  const emit = () => {
    const localDb = readLocalDb();
    const builtInDisabled =
      getBuiltInContentSuppression().disableQuestionBank ||
      Boolean(localDb.platformConfig?.disableBuiltInQuestionBank);
    const activeStarterQuestions = builtInDisabled ? [] : starterQuestions;
    const remoteAndStarter = mergeByIdWithTombstones({
      remoteItems: activeStarterQuestions,
      localItems: latestRemote,
      deletedIds: localDb.deletedIds.questions,
      getId: (q) => q.id,
    });
    const merged = mergeByIdWithTombstones({
      remoteItems: remoteAndStarter,
      localItems: Object.values(localDb.questions),
      deletedIds: localDb.deletedIds.questions,
      getId: (q) => q.id,
    });
    const combinedOverrides = {
      ...remoteOverrides,
      ...localDb.correctedQuestionsBank,
    };
    onChange(applyCanonicalTagOverridesToQuestions(applyCorrectedQuestionOverrides(merged, combinedOverrides)));
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const unsubSuppression = subscribeBuiltInContentSuppression(emit);
  const q = query(collection(db, 'questions'), where('subject', 'in', ['quant', 'reasoning', 'english', 'ga']));
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = mapNormalizedQuestions(
        snap.docs.map((d) => ({ id: d.id, raw: d.data() as Record<string, unknown> }))
      );
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, path);
      emit();
    }
  );
  const overridesQ = query(
    collection(db, 'corrected_questions_bank'),
    where('subject', 'in', ['quant', 'reasoning', 'english', 'ga'])
  );
  const unsubOverrides = onSnapshot(
    overridesQ,
    (snap) => {
      const next: Record<string, CorrectedQuestionOverrideDoc> = {};
      for (const d of snap.docs) {
        const data = d.data() as CorrectedQuestionOverrideDoc;
        next[d.id] = { ...data, id: d.id, questionId: data.questionId || d.id };
      }
      remoteOverrides = next;
      emit();
    },
    () => {
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubOverrides();
    unsubLocal();
    unsubSuppression();
  };
}

export async function addQuestionsBatchWithIds(
  questions: QuestionInput[],
  adminUid: string
): Promise<{ added: number; ids: string[] }> {
  const ids = questions.map(() => makeId('q'));
  const nowMs = Date.now();
  const localDocs: QuestionDoc[] = questions.map((item, idx) => ({
    ...item,
    id: ids[idx],
    topic: item.topic.slice(0, 80) || 'General',
    source: item.source.slice(0, 64) || 'Manual',
    questionEn: item.questionEn.slice(0, 2000),
    optionsEn: item.optionsEn.map((o) => o.slice(0, 500)) as [string, string, string, string],
    createdBy: adminUid,
    createdAt: nowMs,
    updatedAt: nowMs,
  }));

  const saveLocalDocs = (queueSync: boolean) => {
    mutateLocalDb((draft) => {
      for (const qDoc of localDocs) {
        draft.deletedIds.questions = removeTombstone(draft.deletedIds.questions, qDoc.id);
        draft.questions[qDoc.id] = qDoc;
        if (queueSync) {
          queuePendingSyncOp(draft, { entity: 'question', docId: qDoc.id });
        }
      }
    });
    return { added: localDocs.length, ids };
  };

  if (isFirestoreQuotaExceeded()) {
    return saveLocalDocs(true);
  }

  try {
    for (let i = 0; i < questions.length; i += 400) {
      const slice = questions.slice(i, i + 400);
      const sliceIds = ids.slice(i, i + 400);
      const commitSlice = async (includeExtendedMeta: boolean) => {
        const batch = writeBatch(db);
        slice.forEach((item, idx) => {
          const payload = buildQuestionWritePayload(item, adminUid, includeExtendedMeta);
          batch.set(doc(db, 'questions', sliceIds[idx]), payload);
        });
        await batch.commit();
      };

      try {
        await raceWithWriteTimeout(commitSlice(true), 8000);
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message.toLowerCase() : '';
        if (msg.includes('permission') || msg.includes('denied')) {
          await raceWithWriteTimeout(commitSlice(false), 8000);
        } else {
          throw firstErr;
        }
      }
    }
    return saveLocalDocs(false);
  } catch (err) {
    if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return saveLocalDocs(true);
    }
    throw err;
  }
}

export async function addQuestionsBatch(questions: QuestionInput[], adminUid: string): Promise<number> {
  const res = await addQuestionsBatchWithIds(questions, adminUid);
  return res.added;
}

export async function fetchAllQuestionsOnce(): Promise<QuestionDoc[]> {
  const starterFallback = [...getNormalizedStarterQuestions(), ...getAllStaticGkQuestionDocs()];
  const localDb = readLocalDb();
  let fromDb: QuestionDoc[] = [];

  let remoteOverrides: Record<string, CorrectedQuestionOverrideDoc> = {};
  if (!isFirestoreQuotaExceeded()) {
    try {
      const q = query(
        collection(db, 'questions'),
        where('subject', 'in', ['quant', 'reasoning', 'english', 'ga'])
      );
      const ovQ = query(
        collection(db, 'corrected_questions_bank'),
        where('subject', 'in', ['quant', 'reasoning', 'english', 'ga'])
      );
      const timeoutPromise = new Promise<null>((resolve) => {
        setTimeout(() => resolve(null), 3500);
      });
      const [snap, ovSnap] = await Promise.all([
        Promise.race([getDocs(q), timeoutPromise]),
        Promise.race([getDocs(ovQ), timeoutPromise]).catch(() => null),
      ]);
      if (snap) {
        fromDb = mapNormalizedQuestions(
          snap.docs.map((d) => ({ id: d.id, raw: d.data() as Record<string, unknown> }))
        );
      }
      if (ovSnap) {
        for (const d of ovSnap.docs) {
          const data = d.data() as CorrectedQuestionOverrideDoc;
          remoteOverrides[d.id] = { ...data, id: d.id, questionId: data.questionId || d.id };
        }
      }
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    }
  }

  const starterAndRemote = mergeByIdWithTombstones({
    remoteItems: starterFallback,
    localItems: fromDb,
    deletedIds: localDb.deletedIds.questions,
    getId: (q) => q.id,
  });

  const merged = mergeByIdWithTombstones({
    remoteItems: starterAndRemote,
    localItems: Object.values(localDb.questions),
    deletedIds: localDb.deletedIds.questions,
    getId: (q) => q.id,
  });

  return applyCanonicalTagOverridesToQuestions(
    applyCorrectedQuestionOverrides(merged, {
      ...remoteOverrides,
      ...localDb.correctedQuestionsBank,
    })
  );
}

export function notifyQuestionTagOverridesChanged(): void {
  mutateLocalDb(() => {});
}

export async function deleteQuestion(questionId: string): Promise<void> {
  const starterSet = new Set(STARTER_QUESTIONS.map((s) => s.seedId));
  const applyLocal = (remoteConfirmed = false) => {
    mutateLocalDb((draft) => {
      delete draft.questions[questionId];
      delete draft.correctedQuestionsBank[questionId];
      if (!remoteConfirmed || starterSet.has(questionId)) {
        draft.deletedIds.questions = addTombstone(draft.deletedIds.questions, questionId);
      } else {
        draft.deletedIds.questions = removeTombstone(draft.deletedIds.questions, questionId);
      }
    });
    removePendingOpsForTarget([
      `question:${questionId}`,
      `correctedQuestionOverride:${questionId}`,
    ]);
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'questions', questionId));
      batch.delete(doc(db, 'corrected_questions_bank', questionId));
      await batch.commit();
      applyLocal(true);
    },
    applyLocal: () => applyLocal(false),
    op: { entity: 'questionDelete', docId: questionId },
  });
}

export async function updateQuestionVerificationStatus(params: {
  questionId: string;
  verificationStatus: 'admin_verified' | 'pending_review' | 'ai_generated_unverified' | 'rejected';
  verifiedBy: string;
}): Promise<void> {
  const now = Date.now();
  const applyLocal = () => {
    mutateLocalDb((draft) => {
      const existing = draft.questions[params.questionId];
      if (existing) {
        draft.questions[params.questionId] = {
          ...existing,
          verificationStatus: params.verificationStatus,
          verifiedBy: params.verifiedBy,
          verifiedAtMs: now,
        };
      } else {
        const starter = STARTER_QUESTIONS.find((s) => s.seedId === params.questionId);
        if (starter) {
          draft.questions[params.questionId] = {
            id: starter.seedId,
            subject: starter.subject,
            topic: starter.topic,
            difficulty: starter.difficulty,
            source: starter.source,
            questionEn: starter.questionEn,
            questionHi: starter.questionHi,
            optionsEn: [...starter.optionsEn] as [string, string, string, string],
            optionsHi: starter.optionsHi ? ([...starter.optionsHi] as [string, string, string, string]) : undefined,
            correctIndex: starter.correctIndex,
            explanationEn: starter.explanationEn,
            explanationHi: starter.explanationHi,
            shortTrick: starter.shortTrick,
            yearTag: starter.yearTag,
            verificationStatus: params.verificationStatus,
            verifiedBy: params.verifiedBy,
            verifiedAtMs: now,
            createdBy: params.verifiedBy,
          };
        }
      }
    });
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      await setDoc(
        doc(db, 'questions', params.questionId),
        {
          verificationStatus: params.verificationStatus,
          verifiedBy: params.verifiedBy,
          verifiedAtMs: now,
        },
        { merge: true }
      );
      applyLocal();
    },
    applyLocal,
    op: {
      entity: 'question',
      docId: params.questionId,
    },
  });

  recordAdminAuditEntry({
    action: 'question_verify',
    actor: params.verifiedBy || 'admin',
    targetId: params.questionId,
    summary: `Set verificationStatus=${params.verificationStatus}`,
  });
}

export async function wipeAllQuestionsFromFirestore(options?: {
  disableBuiltIn?: boolean;
}): Promise<{
  deleted: number;
  dynamicDeleted: number;
  remoteVerified: boolean;
  error?: string;
}> {
  const disableBuiltIn = options?.disableBuiltIn !== false;
  const starterIds = [
    ...STARTER_QUESTIONS.map((s) => s.seedId),
    ...getAllStaticGkQuestionDocs().map((q) => q.id),
  ];
  const localDb = readLocalDb();
  const localIds = Object.keys(localDb.questions);
  const localDynIds = Object.keys(localDb.dynamicQuestions ?? {});
  let remoteCount = 0;
  let remoteDynCount = 0;
  let remoteVerified = false;
  let remoteError: string | undefined;

  if (!isFirestoreQuotaExceeded()) {
    try {
      const q = query(
        collection(db, 'questions'),
        where('subject', 'in', ['quant', 'reasoning', 'english', 'ga'])
      );
      const snap = await getDocs(q);
      const docs = snap.docs;
      for (let i = 0; i < docs.length; i += 400) {
        const slice = docs.slice(i, i + 400);
        const batch = writeBatch(db);
        for (const d of slice) {
          batch.delete(d.ref);
        }
        await batch.commit();
        remoteCount += slice.length;
      }
      // Also wipe AI-saved dynamicQuestions
      const dynSnap = await getDocs(
        query(
          collection(db, 'dynamicQuestions'),
          where('subject', 'in', ['quant', 'reasoning', 'english', 'ga'])
        )
      ).catch(() => null);
      if (dynSnap && !dynSnap.empty) {
        for (let i = 0; i < dynSnap.docs.length; i += 400) {
          const slice = dynSnap.docs.slice(i, i + 400);
          const batch = writeBatch(db);
          for (const d of slice) batch.delete(d.ref);
          await batch.commit();
          remoteDynCount += slice.length;
        }
      }
      // Also purge obsolete overrides in corrected_questions_bank
      const ovSnap = await getDocs(
        query(
          collection(db, 'corrected_questions_bank'),
          where('subject', 'in', ['quant', 'reasoning', 'english', 'ga'])
        )
      ).catch(() => null);
      if (ovSnap && !ovSnap.empty) {
        for (let i = 0; i < ovSnap.docs.length; i += 400) {
          const slice = ovSnap.docs.slice(i, i + 400);
          const batch = writeBatch(db);
          for (const d of slice) batch.delete(d.ref);
          await batch.commit();
        }
      }
      remoteVerified = true;
    } catch (err) {
      if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
        if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
        remoteError = err instanceof Error ? err.message : 'Firestore unreachable during wipe.';
      } else {
        throw err;
      }
    }
  } else {
    remoteError = 'Firestore quota active; remote questions could not be wiped.';
  }

  const allWipedIds = Array.from(
    new Set([...(remoteVerified ? starterIds : [...localIds, ...localDynIds, ...starterIds])])
  );
  mutateLocalDb((draft) => {
    draft.questions = {};
    draft.dynamicQuestions = {};
    draft.correctedQuestionsBank = {};
    for (const id of allWipedIds) {
      draft.deletedIds.questions = addTombstone(draft.deletedIds.questions, id);
    }
  });

  if (disableBuiltIn) {
    await savePlatformConfig({ disableBuiltInQuestionBank: true }).catch(() => {});
  }

  recordAdminAuditEntry({
    action: 'bulk_action',
    actor: 'admin',
    targetId: 'question_bank',
    summary: `Wiped Question Bank (${remoteCount} cloud, ${remoteDynCount} dynamic, builtInDisabled=${disableBuiltIn})`,
  });

  return {
    deleted: remoteVerified ? Math.max(remoteCount, localIds.length) : localIds.length,
    dynamicDeleted: remoteVerified ? Math.max(remoteDynCount, localDynIds.length) : localDynIds.length,
    remoteVerified,
    ...(remoteError ? { error: remoteError } : {}),
  };
}

export async function fetchQuestionsByIds(ids: string[]): Promise<QuestionDoc[]> {
  const localDb = readLocalDb();
  const starterById = new Map(STARTER_QUESTIONS.map((s) => [s.seedId, s]));
  const staticGkById = new Map(getAllStaticGkQuestionDocs().map((q) => [q.id, q]));
  const getStarterFallback = (id: string): QuestionDoc | null => {
    const staticGk = staticGkById.get(id);
    if (staticGk) return staticGk;
    const fallback = starterById.get(id);
    if (!fallback) return null;
    return normalizeQuestionDoc(fallback as unknown as Record<string, unknown>, fallback.seedId);
  };

  const resultsById = new Map<string, QuestionDoc>();
  const missingIds: string[] = [];

  for (const id of ids) {
    const localDoc = localDb.questions[id] ?? localDb.dynamicQuestions?.[id];
    if (localDoc) {
      resultsById.set(id, localDoc);
    } else if (staticGkById.has(id)) {
      resultsById.set(id, staticGkById.get(id)!);
    } else {
      missingIds.push(id);
    }
  }

  if (missingIds.length > 0 && !isFirestoreQuotaExceeded()) {
    try {
      const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 10000));
      const snapsPromise = Promise.all(
        missingIds.map((id) =>
          getDoc(doc(db, 'questions', id))
            .then((s) => (s.exists() ? s : getDoc(doc(db, 'dynamicQuestions', id)).catch(() => null)))
            .catch(() => null)
        )
      );
      const snaps = await Promise.race([snapsPromise, timeoutPromise]);
      if (snaps) {
        snaps.forEach((snap, idx) => {
          const id = missingIds[idx];
          if (snap && snap.exists()) {
            const normalized = normalizeQuestionDoc(snap.data() as Record<string, unknown>, snap.id);
            if (normalized) resultsById.set(id, normalized);
          }
        });
      }
    } catch {
      // Fall back cleanly below
    }
  }

  const stillMissing = ids.filter((id) => !resultsById.has(id) && !getStarterFallback(id));
  if (stillMissing.length > 0) {
    try {
      const [t1Bank, t2Bank, packs] = await Promise.all([
        loadStaticQuestionsForTier('tier1', 'all', undefined, { ignoreSuppression: true }).catch(() => []),
        loadStaticQuestionsForTier('tier2', 'all', undefined, { ignoreSuppression: true }).catch(() => []),
        listOfflineMockPacks().catch(() => []),
      ]);
      for (const q of [...t1Bank, ...t2Bank]) {
        if (!resultsById.has(q.id)) {
          resultsById.set(q.id, q);
        }
      }
      for (const pack of packs) {
        for (const q of pack.questions) {
          if (!resultsById.has(q.id)) {
            resultsById.set(q.id, q);
          }
        }
      }
    } catch {
      // Ignore offline/IDB read failures cleanly
    }
  }

  const ordered: QuestionDoc[] = [];
  for (const id of ids) {
    const found = resultsById.get(id) ?? getStarterFallback(id);
    if (found) ordered.push(found);
  }
  const overrideMap: Record<string, CorrectedQuestionOverrideDoc> = {
    ...localDb.correctedQuestionsBank,
  };
  if (!isFirestoreQuotaExceeded() && ordered.length > 0) {
    try {
      const ovSnaps = await Promise.race([
        Promise.all(ordered.map((q) => getDoc(doc(db, 'corrected_questions_bank', q.id)).catch(() => null))),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
      ]);
      if (ovSnaps) {
        ovSnaps.forEach((s) => {
          if (s && s.exists()) {
            const data = s.data() as CorrectedQuestionOverrideDoc;
            overrideMap[s.id] = { ...data, id: s.id, questionId: data.questionId || s.id };
          }
        });
      }
    } catch {
      // Fall back cleanly to local overrides
    }
  }
  return applyCorrectedQuestionOverrides(ordered, overrideMap);
}

// --- Mock Tests ---

export function subscribeMockTests(
  isAdmin: boolean,
  onChange: (tests: MockTestDoc[]) => void
): Unsubscribe {
  const path = 'tests';
  const starterTests = getNormalizedStarterTests();
  let latestRemote: MockTestDoc[] = [];

  const emit = () => {
    const localDb = readLocalDb();
    const builtInDisabled =
      getBuiltInContentSuppression().disableMockTests ||
      Boolean(localDb.platformConfig?.disableBuiltInMockTests);
    const activeStarterTests = builtInDisabled ? [] : starterTests;
    const starterAndRemote = mergeByIdWithTombstones({
      remoteItems: activeStarterTests,
      localItems: latestRemote,
      deletedIds: localDb.deletedIds.tests,
      getId: (t) => t.id,
    });
    const localById = localDb.tests;
    const merged = mergeByIdWithTombstones({
      remoteItems: starterAndRemote,
      localItems: Object.values(localById),
      deletedIds: localDb.deletedIds.tests,
      getId: (t) => t.id,
    })
      .map((t) => {
        const localMeta = localById[t.id];
        if (!localMeta) return t;
        return {
          ...t,
          ...(t.assessmentType ?? localMeta.assessmentType
            ? { assessmentType: t.assessmentType ?? localMeta.assessmentType }
            : {}),
          ...(t.cameraPolicy ?? localMeta.cameraPolicy
            ? { cameraPolicy: t.cameraPolicy ?? localMeta.cameraPolicy }
            : {}),
          ...(t.examTier ?? localMeta.examTier
            ? { examTier: t.examTier ?? localMeta.examTier }
            : {}),
        };
      })
      .filter((t) => (isAdmin ? true : Boolean(t.published)));
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const unsubSuppression = subscribeBuiltInContentSuppression(emit);
  const q = isAdmin
    ? query(collection(db, 'tests'), where('published', 'in', [true, false]))
    : query(collection(db, 'tests'), where('published', '==', true));
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MockTestDoc, 'id'>) }));
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, path);
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
    unsubSuppression();
  };
}

export async function fetchMockTestById(testId: string): Promise<MockTestDoc | null> {
  if (!testId) return null;
  const localDb = readLocalDb();
  if (localDb.deletedIds.tests.includes(testId)) return null;
  if (localDb.tests[testId]) return localDb.tests[testId];

  if (!isFirestoreQuotaExceeded()) {
    try {
      const snap = await getDoc(doc(db, 'tests', testId));
      if (snap.exists()) {
        return { id: snap.id, ...(snap.data() as Omit<MockTestDoc, 'id'>) };
      }
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    }
  }

  const builtInDisabled =
    getBuiltInContentSuppression().disableMockTests ||
    Boolean(localDb.platformConfig?.disableBuiltInMockTests);
  if (!builtInDisabled) {
    const starter = getNormalizedStarterTests().find((t) => t.id === testId);
    if (starter) return starter;
  }

  try {
    const offlinePack = await getOfflineMockPack(testId);
    if (offlinePack?.test) return offlinePack.test;
  } catch {
    // Ignore IDB read failures
  }

  return null;
}

export async function createMockTest(
  input: Omit<MockTestDoc, 'id' | 'createdAt' | 'updatedAt' | 'questionCount'>
): Promise<string> {
  const id = makeId('test');
  const nowMs = Date.now();
  const cleanQuestionIds = input.questionIds.slice(0, 100);
  const localDoc: MockTestDoc = {
    id,
    title: input.title.trim().slice(0, 120),
    subjectScope: input.subjectScope,
    durationMinutes: Math.max(1, Math.min(240, Math.round(input.durationMinutes))),
    positiveMarks: Number(input.positiveMarks),
    negativeMarks: Number(input.negativeMarks),
    questionIds: cleanQuestionIds,
    questionCount: cleanQuestionIds.length,
    published: Boolean(input.published),
    ...(input.examMode ? { examMode: input.examMode } : {}),
    ...(input.topicTag ? { topicTag: input.topicTag.slice(0, 80) } : {}),
    ...(input.sectionOrder ? { sectionOrder: input.sectionOrder.slice(0, 4) } : {}),
    ...(typeof input.sectionDurationSec === 'number'
      ? { sectionDurationSec: Math.max(60, Math.min(7200, Math.round(input.sectionDurationSec))) }
      : {}),
    ...(input.assessmentType ? { assessmentType: input.assessmentType } : {}),
    ...(input.cameraPolicy ? { cameraPolicy: input.cameraPolicy } : {}),
    ...(input.examTier ? { examTier: input.examTier } : {}),
    ...(typeof input.expiresAtMs === 'number' ? { expiresAtMs: input.expiresAtMs } : {}),
    createdBy: input.createdBy,
    createdAt: nowMs,
    updatedAt: nowMs,
  };

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      draft.deletedIds.tests = removeTombstone(draft.deletedIds.tests, id);
      draft.tests[id] = localDoc;
    });
    return id;
  };

  return executeWriteWithLocalFallback({
    tryRemote: async () => {
      await setDoc(doc(db, 'tests', id), {
        title: localDoc.title,
        subjectScope: localDoc.subjectScope,
        durationMinutes: localDoc.durationMinutes,
        positiveMarks: localDoc.positiveMarks,
        negativeMarks: localDoc.negativeMarks,
        questionIds: localDoc.questionIds,
        questionCount: localDoc.questionCount,
        published: localDoc.published,
        ...(localDoc.examMode ? { examMode: localDoc.examMode } : {}),
        ...(localDoc.examTier ? { examTier: localDoc.examTier } : {}),
        ...(typeof localDoc.expiresAtMs === 'number' ? { expiresAtMs: localDoc.expiresAtMs } : {}),
        ...(localDoc.topicTag ? { topicTag: localDoc.topicTag } : {}),
        ...(localDoc.sectionOrder ? { sectionOrder: localDoc.sectionOrder } : {}),
        ...(typeof localDoc.sectionDurationSec === 'number'
          ? { sectionDurationSec: localDoc.sectionDurationSec }
          : {}),
        createdBy: localDoc.createdBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return applyLocal();
    },
    applyLocal,
    op: { entity: 'test', docId: id },
  });
}

export async function toggleMockTestPublish(testId: string, published: boolean): Promise<void> {
  const existing = await fetchMockTestById(testId);
  const nowMs = Date.now();
  const applyLocal = () => {
    mutateLocalDb((draft) => {
      const base = draft.tests[testId] ?? existing;
      if (base) {
        draft.tests[testId] = {
          ...base,
          published: Boolean(published),
          updatedAt: nowMs,
        };
      }
    });
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      await updateDoc(doc(db, 'tests', testId), {
        published,
        updatedAt: serverTimestamp(),
      });
      applyLocal();
    },
    applyLocal,
    op: { entity: 'test', docId: testId },
  });
}

export async function deleteMockTest(testId: string): Promise<void> {
  const starterSet = new Set(STARTER_TESTS.map((t) => t.seedId));
  const applyLocal = (remoteConfirmed = false) => {
    mutateLocalDb((draft) => {
      delete draft.tests[testId];
      if (!remoteConfirmed || starterSet.has(testId)) {
        draft.deletedIds.tests = addTombstone(draft.deletedIds.tests, testId);
      } else {
        draft.deletedIds.tests = removeTombstone(draft.deletedIds.tests, testId);
      }
    });
    removePendingOpsForTarget([`test:${testId}`]);
    void deleteOfflineMockPack(testId);
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      await deleteDoc(doc(db, 'tests', testId));
      applyLocal(true);
    },
    applyLocal: () => applyLocal(false),
    op: { entity: 'testDelete', docId: testId },
  });
}

export async function wipeAllMockTestsFromFirestore(options?: {
  disableBuiltIn?: boolean;
}): Promise<{
  deleted: number;
  remoteVerified: boolean;
  error?: string;
}> {
  const disableBuiltIn = options?.disableBuiltIn !== false;
  const starterIds = STARTER_TESTS.map((t) => t.seedId);
  const localIds = Object.keys(readLocalDb().tests);
  let remoteCount = 0;
  let remoteVerified = false;
  let remoteError: string | undefined;

  if (!isFirestoreQuotaExceeded()) {
    try {
      const q = query(collection(db, 'tests'), where('published', 'in', [true, false]));
      const snap = await getDocs(q);
      const docs = snap.docs;
      for (let i = 0; i < docs.length; i += 400) {
        const slice = docs.slice(i, i + 400);
        const batch = writeBatch(db);
        for (const d of slice) {
          batch.delete(d.ref);
        }
        await batch.commit();
        remoteCount += slice.length;
      }
      remoteVerified = true;
    } catch (err) {
      if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
        if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
        remoteError = err instanceof Error ? err.message : 'Firestore unreachable during mock wipe.';
      } else {
        throw err;
      }
    }
  } else {
    remoteError = 'Firestore quota active; remote mock tests could not be wiped.';
  }

  const allWipedIds = Array.from(
    new Set([...(remoteVerified ? starterIds : [...localIds, ...starterIds])])
  );
  mutateLocalDb((draft) => {
    draft.tests = {};
    for (const id of allWipedIds) {
      draft.deletedIds.tests = addTombstone(draft.deletedIds.tests, id);
    }
  });
  for (const id of localIds) {
    removePendingOpsForTarget([`test:${id}`]);
    void deleteOfflineMockPack(id);
  }

  if (disableBuiltIn) {
    await savePlatformConfig({
      disableBuiltInMockTests: true,
      dailyAutoMockEnabled: false,
    }).catch(() => {});
  }

  recordAdminAuditEntry({
    action: 'bulk_action',
    actor: 'admin',
    targetId: 'mock_tests',
    summary: `Wiped Mock Tests (${remoteCount} cloud, builtInDisabled=${disableBuiltIn})`,
  });

  return {
    deleted: remoteVerified ? Math.max(remoteCount, localIds.length) : localIds.length,
    remoteVerified,
    ...(remoteError ? { error: remoteError } : {}),
  };
}

export async function wipeAllQuestionsAndMocks(options?: {
  clearQuestions?: boolean;
  clearMocks?: boolean;
  disableBuiltInQuestions?: boolean;
  disableBuiltInMocks?: boolean;
}): Promise<{
  questionsDeleted: number;
  dynamicQuestionsDeleted: number;
  mocksDeleted: number;
  remoteVerified: boolean;
  error?: string;
}> {
  const clearQuestions = options?.clearQuestions !== false;
  const clearMocks = options?.clearMocks !== false;
  const disableBuiltInQuestions = options?.disableBuiltInQuestions ?? clearQuestions;
  const disableBuiltInMocks = options?.disableBuiltInMocks ?? clearMocks;

  let questionsDeleted = 0;
  let dynamicQuestionsDeleted = 0;
  let mocksDeleted = 0;
  let remoteVerified = true;
  const errors: string[] = [];

  if (clearQuestions) {
    const qRes = await wipeAllQuestionsFromFirestore({ disableBuiltIn: disableBuiltInQuestions });
    questionsDeleted = qRes.deleted;
    dynamicQuestionsDeleted = qRes.dynamicDeleted;
    if (!qRes.remoteVerified) remoteVerified = false;
    if (qRes.error) errors.push(qRes.error);
  }
  if (clearMocks) {
    const mRes = await wipeAllMockTestsFromFirestore({ disableBuiltIn: disableBuiltInMocks });
    mocksDeleted = mRes.deleted;
    if (!mRes.remoteVerified) remoteVerified = false;
    if (mRes.error) errors.push(mRes.error);
  }

  return {
    questionsDeleted,
    dynamicQuestionsDeleted,
    mocksDeleted,
    remoteVerified,
    ...(errors.length > 0 ? { error: errors.join(' ') } : {}),
  };
}

export async function restoreBuiltInContentBanks(targets: {
  questionBank?: boolean;
  mockTests?: boolean;
}): Promise<void> {
  const patch: Partial<PlatformConfig> = {};
  if (targets.questionBank) {
    patch.disableBuiltInQuestionBank = false;
  }
  if (targets.mockTests) {
    patch.disableBuiltInMockTests = false;
  }
  mutateLocalDb((draft) => {
    if (targets.questionBank) {
      const starterIds = [
        ...STARTER_QUESTIONS.map((s) => s.seedId),
        ...getAllStaticGkQuestionDocs().map((q) => q.id),
      ];
      for (const id of starterIds) {
        draft.deletedIds.questions = removeTombstone(draft.deletedIds.questions, id);
      }
    }
    if (targets.mockTests) {
      for (const t of STARTER_TESTS) {
        draft.deletedIds.tests = removeTombstone(draft.deletedIds.tests, t.seedId);
      }
    }
  });
  await savePlatformConfig(patch);
  recordAdminAuditEntry({
    action: 'bulk_action',
    actor: 'admin',
    targetId: 'builtin_banks',
    summary: `Restored built-in banks (questionBank=${Boolean(targets.questionBank)}, mockTests=${Boolean(targets.mockTests)})`,
  });
}

// --- Attempts, Submission & Auto Revision Vault ---

export function subscribeAttempts(
  uid: string | null,
  onChange: (attempts: TestAttemptDoc[]) => void
): Unsubscribe {
  const path = 'attempts';
  let latestRemote: TestAttemptDoc[] = [];

  const emit = () => {
    const localDb = readLocalDb();
    const localById = localDb.attempts;
    const localList = Object.values(localById).filter((a) => (uid ? a.uid === uid : true));
    const merged = mergeByIdWithTombstones({
      remoteItems: latestRemote,
      localItems: localList,
      getId: (a) => a.id,
    })
      .map((a) => {
        const localMeta = localById[a.id];
        if (!localMeta) return a;
        return {
          ...a,
          ...(a.assessmentType ?? localMeta.assessmentType
            ? { assessmentType: a.assessmentType ?? localMeta.assessmentType }
            : {}),
          ...(a.examTier ?? localMeta.examTier
            ? { examTier: a.examTier ?? localMeta.examTier }
            : {}),
        };
      })
      .sort((a, b) => extractCreatedOrUpdatedMs(b.createdAt) - extractCreatedOrUpdatedMs(a.createdAt));
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = uid
    ? query(collection(db, 'attempts'), where('uid', '==', uid))
    : query(
        collection(db, 'attempts'),
        where('subjectScope', 'in', ['full', 'quant', 'reasoning', 'english', 'ga'])
      );
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TestAttemptDoc, 'id'>) }));
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, path);
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export async function submitTestAttempt(params: {
  uid: string;
  studentName: string;
  targetPost: string;
  test: MockTestDoc;
  questions: QuestionDoc[];
  responsesById: Record<string, QuestionResponseState>;
  scoringConfig: ScoringConfig;
  currentLeaderboard?: LeaderboardEntry | null;
  activityMultiplier?: number;
  activityTierLabel?: string;
  examSessionId?: string;
  flaggedQuestionIds?: string[];
}) {
  const {
    uid,
    studentName,
    targetPost,
    test,
    questions,
    responsesById,
    scoringConfig,
    currentLeaderboard,
    activityMultiplier = 1,
    activityTierLabel,
    examSessionId,
    flaggedQuestionIds = [],
  } = params;

  const attemptId = resolveDeterministicAttemptId(uid, examSessionId, () => makeId('att'));
  const localDb = readLocalDb();
  const isBrowserOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  let remotePrior: TestAttemptDoc[] = [];
  let remoteReachable = !isFirestoreQuotaExceeded() && !isBrowserOffline;
  if (remoteReachable) {
    try {
      const priorSnap = await raceWithWriteTimeout(
        getDocs(query(collection(db, 'attempts'), where('uid', '==', uid))),
        1500
      );
      remotePrior = priorSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TestAttemptDoc, 'id'>) }));
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      if (shouldFallbackToLocalOnError(err)) remoteReachable = false;
    }
  }
  const mergedPrior = mergeByIdWithTombstones({
    remoteItems: remotePrior,
    localItems: Object.values(localDb.attempts).filter((a) => a.uid === uid),
    getId: (a) => a.id,
  });

  // Idempotency guard: if this exact examSessionId attempt was already recorded locally or remotely,
  // never double-credit XP or mutate leaderboard stats on retry.
  const existingDuplicate = mergedPrior.find((data) => data.id === attemptId);
  const hasPriorCompleteAttempt = mergedPrior.some(
    (data) => data.id !== attemptId && data.testId === test.id && isAttemptComplete(data)
  );

  const outcome = calculateTestOutcome(
    questions,
    responsesById,
    test,
    scoringConfig,
    activityMultiplier,
    { isRepeatAttempt: hasPriorCompleteAttempt }
  );

  if (existingDuplicate) {
    await deleteTestDraft(uid, test.id);
    return {
      attemptId,
      outcome: {
        ...outcome,
        xpEarned: existingDuplicate.xpEarned,
      },
      masteredVaultCount: 0,
    };
  }

  const nowMs = Date.now();
  const resolvedAssessmentType =
    test.assessmentType ??
    resolveAssessmentKind({
      examTier: test.examTier,
      subjectScope: test.subjectScope,
      topicTag: test.topicTag,
      questionCount: questions.length,
      maxScore: outcome.maxScore,
      testId: test.id,
      testTitle: test.title,
      examMode: test.examMode,
    });
  const attemptRecord: TestAttemptDoc = {
    id: attemptId,
    uid,
    studentName: studentName.slice(0, 80),
    testId: test.id,
    testTitle: test.title.slice(0, 120),
    subjectScope: test.subjectScope,
    assessmentType: resolvedAssessmentType,
    ...(test.examTier ? { examTier: test.examTier } : {}),
    ...(test.topicTag ? { topicTag: test.topicTag.trim().slice(0, 80) } : {}),
    score: outcome.score,
    maxScore: outcome.maxScore,
    accuracy: outcome.accuracy,
    correctCount: outcome.correctCount,
    wrongCount: outcome.wrongCount,
    skippedCount: outcome.skippedCount,
    totalTimeSec: outcome.totalTimeSec,
    xpEarned: outcome.xpEarned,
    sectionStats: outcome.sectionStats,
    createdAt: nowMs,
  };

  const responseMap: Record<string, SavedAttemptResponseDoc> = {};
  for (const r of outcome.perQuestionResults) {
    responseMap[r.questionId] = {
      questionId: r.questionId,
      selectedIndex: r.selectedIndex,
      isCorrect: r.isCorrect,
      timeSpentSec: Math.max(0, Math.min(3600, r.timeSpentSec)),
      markedForReview: r.markedForReview,
    };
  }

  let nextLbEntry: LeaderboardEntry | null = null;
  let ledgerEntry: XpLedgerEntryDoc | null = null;
  if (outcome.isComplete && !outcome.isRepeatAttempt) {
    const rawBaseLb =
      currentLeaderboard ??
      localDb.leaderboard[uid] ?? {
        uid,
        displayName: studentName,
        targetPost,
        cohortId: 'ssc_cgl_vip',
        totalXp: 0,
        testsAttempted: 0,
        bestScore: 0,
        avgAccuracy: 0,
        totalTimeSec: 0,
      };
    const completedPrior = mergedPrior.filter((a) => a.id !== attemptId && isAttemptComplete(a));
    let baseLb: LeaderboardEntry = { ...rawBaseLb };
    if (
      baseLb.testsAttempted > 0 &&
      completedPrior.length >= baseLb.testsAttempted
    ) {
      if (typeof baseLb.accuracyAttemptedTotal !== 'number') {
        const totCorrect = completedPrior.reduce((s, a) => s + Math.max(0, a.correctCount), 0);
        const totAttempted = completedPrior.reduce(
          (s, a) => s + Math.max(0, a.correctCount + a.wrongCount),
          0
        );
        if (totAttempted > 0) {
          baseLb = {
            ...baseLb,
            accuracyCorrectTotal: totCorrect,
            accuracyAttemptedTotal: totAttempted,
          };
        }
      }
      if (typeof baseLb.bestScorePercent !== 'number') {
        const withMax = completedPrior.filter((a) => a.maxScore > 0);
        if (withMax.length > 0) {
          const bestAtt = withMax.reduce((best, a) =>
            a.score / a.maxScore > best.score / best.maxScore ? a : best
          );
          baseLb = {
            ...baseLb,
            bestScore: bestAtt.score,
            bestScoreMax: bestAtt.maxScore,
            bestScorePercent: Math.round((bestAtt.score / bestAtt.maxScore) * 1000) / 10,
          };
        }
      }
    }
    const nextStats = computeUpdatedLeaderboardStats(baseLb, outcome);
    nextLbEntry = {
      uid,
      displayName: studentName.slice(0, 80),
      targetPost: targetPost.slice(0, 80),
      cohortId: 'ssc_cgl_vip',
      ...nextStats,
      updatedAt: nowMs,
    };
    if (outcome.xpEarned > 0) {
      const multTag =
        outcome.activityMultiplier !== 1
          ? ` (${outcome.activityMultiplier}x ${activityTierLabel ?? 'Activity'})`
          : '';
      const ledgerId = resolveDeterministicXpLedgerId(attemptId, 'xp');
      ledgerEntry = {
        id: ledgerId,
        uid,
        studentName: studentName.slice(0, 80),
        deltaXp: outcome.xpEarned,
        reason: `Completed ${test.title}${multTag}`.slice(0, 200),
        sourceType: 'test',
        refId: attemptId,
        createdBy: uid,
        createdAt: nowMs,
      };
    }
  }

  const flaggedSet = new Set(flaggedQuestionIds);
  const flaggedExtraEntries = questions
    .filter((q) => flaggedSet.has(q.id))
    .map((q) => ({
      questionId: q.id,
      subject: q.subject,
      lastSelectedIndex: responsesById[q.id]?.selectedIndex ?? -1,
    }));

  const applyLocalVault = (existingMap: Map<string, RevisionItemDoc>, queueSync: boolean): number => {
    let masteredCount = 0;
    if (outcome.attemptedCount <= 0 && flaggedExtraEntries.length === 0) return 0;

    mutateLocalDb((draft) => {
      if (!draft.revisionVault[uid]) draft.revisionVault[uid] = {};
      const entryMap = new Map<string, { questionId: string; subject: SubjectKey; lastSelectedIndex: number }>();
      for (const item of [...outcome.wrongItems, ...outcome.skippedItems, ...flaggedExtraEntries]) {
        entryMap.set(item.questionId, item);
      }
      const vaultEntries = Array.from(entryMap.values());
      for (const item of vaultEntries) {
        const tombKey = `${uid}::${item.questionId}`;
        draft.deletedIds.revisionVault = removeTombstone(draft.deletedIds.revisionVault, tombKey);
        const prev = draft.revisionVault[uid][item.questionId] ?? existingMap.get(item.questionId);
        draft.revisionVault[uid][item.questionId] = {
          id: item.questionId,
          uid,
          questionId: item.questionId,
          testId: test.id,
          testTitle: test.title.slice(0, 120),
          subject: item.subject,
          lastSelectedIndex: item.lastSelectedIndex,
          mastered: false,
          ...(prev?.aiDeepNote ? { aiDeepNote: prev.aiDeepNote } : {}),
          createdAt: prev?.createdAt ?? nowMs,
          updatedAt: nowMs,
        };
        if (queueSync) {
          queuePendingSyncOp(draft, { entity: 'revisionItem', uid, docId: item.questionId });
        }
      }

      for (const r of outcome.perQuestionResults) {
        if (!r.isCorrect || flaggedSet.has(r.questionId)) continue;
        const prevVault = draft.revisionVault[uid][r.questionId] ?? existingMap.get(r.questionId);
        if (prevVault && !prevVault.mastered) {
          masteredCount += 1;
          draft.revisionVault[uid][r.questionId] = {
            ...prevVault,
            id: r.questionId,
            mastered: true,
            updatedAt: nowMs,
          };
          if (queueSync) {
            queuePendingSyncOp(draft, { entity: 'revisionItem', uid, docId: r.questionId });
          }
        }
      }
    });

    return masteredCount;
  };

  const applyLocalSubmission = async (queueSync: boolean) => {
    mutateLocalDb((draft) => {
      draft.attempts[attemptId] = attemptRecord;
      draft.attemptResponses[attemptId] = responseMap;
      if (nextLbEntry) {
        draft.leaderboard[uid] = nextLbEntry;
        if (queueSync) {
          queuePendingSyncOp(draft, { entity: 'leaderboard', docId: uid });
        }
      }
      if (ledgerEntry) {
        draft.xpLedger[ledgerEntry.id] = ledgerEntry;
        if (queueSync) {
          queuePendingSyncOp(draft, { entity: 'xpLedger', docId: ledgerEntry.id });
        }
      }
      if (queueSync) {
        queuePendingSyncOp(draft, { entity: 'attempt', uid, docId: attemptId });
      }
    });
    if (queueSync) {
      try {
        localStorage.removeItem(localDraftStorageKey(uid, test.id));
        localStorage.removeItem(legacyDraftStorageKey(uid, test.id));
      } catch {
        // Ignore
      }
      void deleteOfflineExamDraft(uid, test.id);
    } else {
      await deleteTestDraft(uid, test.id);
    }
    const localExistingMap = new Map(Object.entries(readLocalDb().revisionVault[uid] ?? {}));
    const masteredVaultCount = applyLocalVault(localExistingMap, queueSync);
    void recordDailyQuestionActivity({
      uid,
      studentName: attemptRecord.studentName,
      attemptedCount: outcome.attemptedCount,
      correctCount: outcome.correctCount,
      timeSec: outcome.totalTimeSec,
      isTestCompleted: outcome.isComplete,
      sectionStats: outcome.sectionStats,
    });
    return { attemptId, outcome, masteredVaultCount };
  };

  if (!remoteReachable || isFirestoreQuotaExceeded()) {
    return applyLocalSubmission(true);
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'attempts', attemptId), {
      uid,
      studentName: attemptRecord.studentName,
      testId: attemptRecord.testId,
      testTitle: attemptRecord.testTitle,
      subjectScope: attemptRecord.subjectScope,
      ...(attemptRecord.assessmentType ? { assessmentType: attemptRecord.assessmentType } : {}),
      ...(attemptRecord.examTier ? { examTier: attemptRecord.examTier } : {}),
      ...(attemptRecord.topicTag ? { topicTag: attemptRecord.topicTag } : {}),
      score: attemptRecord.score,
      maxScore: attemptRecord.maxScore,
      accuracy: attemptRecord.accuracy,
      correctCount: attemptRecord.correctCount,
      wrongCount: attemptRecord.wrongCount,
      skippedCount: attemptRecord.skippedCount,
      totalTimeSec: attemptRecord.totalTimeSec,
      xpEarned: attemptRecord.xpEarned,
      sectionStats: attemptRecord.sectionStats,
      createdAt: serverTimestamp(),
    });

    for (const r of outcome.perQuestionResults) {
      batch.set(doc(db, 'attempts', attemptId, 'responses', r.questionId), {
        uid,
        questionId: r.questionId,
        selectedIndex: r.selectedIndex,
        isCorrect: r.isCorrect,
        timeSpentSec: Math.max(0, Math.min(3600, r.timeSpentSec)),
        markedForReview: r.markedForReview,
        createdAt: serverTimestamp(),
      });
    }

    if (nextLbEntry) {
      batch.set(doc(db, 'leaderboard', uid), {
        uid: nextLbEntry.uid,
        displayName: nextLbEntry.displayName,
        targetPost: nextLbEntry.targetPost,
        cohortId: nextLbEntry.cohortId,
        totalXp: nextLbEntry.totalXp,
        testsAttempted: nextLbEntry.testsAttempted,
        bestScore: nextLbEntry.bestScore,
        avgAccuracy: nextLbEntry.avgAccuracy,
        totalTimeSec: nextLbEntry.totalTimeSec,
        updatedAt: serverTimestamp(),
      });
    }

    if (ledgerEntry) {
      batch.set(doc(db, 'xpLedger', ledgerEntry.id), {
        uid: ledgerEntry.uid,
        studentName: ledgerEntry.studentName,
        deltaXp: ledgerEntry.deltaXp,
        reason: ledgerEntry.reason,
        sourceType: ledgerEntry.sourceType,
        refId: ledgerEntry.refId,
        createdBy: ledgerEntry.createdBy,
        createdAt: serverTimestamp(),
      });
    }

    await raceWithWriteTimeout(batch.commit(), 8000);
    await deleteTestDraft(uid, test.id);

    let masteredVaultCount = 0;
    if (outcome.attemptedCount > 0 || flaggedExtraEntries.length > 0) {
      const vaultSnap = await raceWithWriteTimeout(
        getDocs(query(collection(db, 'students', uid, 'revisionVault'), where('uid', '==', uid))),
        5000
      );
      const existingVaultMap = new Map(vaultSnap.docs.map((d) => [d.id, d.data() as RevisionItemDoc]));
      const vaultTasks: Promise<unknown>[] = [];

      const remoteEntryMap = new Map<string, { questionId: string; subject: SubjectKey; lastSelectedIndex: number }>();
      for (const item of [...outcome.wrongItems, ...outcome.skippedItems, ...flaggedExtraEntries]) {
        remoteEntryMap.set(item.questionId, item);
      }
      const vaultEntries = Array.from(remoteEntryMap.values());
      for (const item of vaultEntries) {
        const revRef = doc(db, 'students', uid, 'revisionVault', item.questionId);
        if (existingVaultMap.has(item.questionId)) {
          vaultTasks.push(
            updateDoc(revRef, {
              testTitle: test.title.slice(0, 120),
              lastSelectedIndex: item.lastSelectedIndex,
              mastered: false,
              updatedAt: serverTimestamp(),
            })
          );
        } else {
          vaultTasks.push(
            setDoc(revRef, {
              uid,
              questionId: item.questionId,
              testId: test.id,
              testTitle: test.title.slice(0, 120),
              subject: item.subject,
              lastSelectedIndex: item.lastSelectedIndex,
              mastered: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        }
      }

      for (const r of outcome.perQuestionResults) {
        if (!r.isCorrect || flaggedSet.has(r.questionId)) continue;
        const prevVault = existingVaultMap.get(r.questionId);
        if (prevVault && !prevVault.mastered) {
          masteredVaultCount += 1;
          vaultTasks.push(
            updateDoc(doc(db, 'students', uid, 'revisionVault', r.questionId), {
              mastered: true,
              updatedAt: serverTimestamp(),
            })
          );
        }
      }

      if (vaultTasks.length > 0) {
        await raceWithWriteTimeout(Promise.all(vaultTasks), 8000);
      }
      applyLocalVault(existingVaultMap, false);
    }

    mutateLocalDb((draft) => {
      draft.attempts[attemptId] = attemptRecord;
      draft.attemptResponses[attemptId] = responseMap;
      if (nextLbEntry) draft.leaderboard[uid] = nextLbEntry;
      if (ledgerEntry) draft.xpLedger[ledgerEntry.id] = ledgerEntry;
    });

    void recordDailyQuestionActivity({
      uid,
      studentName: attemptRecord.studentName,
      attemptedCount: outcome.attemptedCount,
      correctCount: outcome.correctCount,
      timeSec: outcome.totalTimeSec,
      isTestCompleted: outcome.isComplete,
      sectionStats: outcome.sectionStats,
    });

    return { attemptId, outcome, masteredVaultCount };
  } catch (err) {
    if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return applyLocalSubmission(true);
    }
    throw err;
  }
}

// --- Revision Vault ---

export function subscribeRevisionVault(
  uid: string,
  onChange: (items: RevisionItemDoc[]) => void
): Unsubscribe {
  const path = `students/${uid}/revisionVault`;
  let latestRemote: RevisionItemDoc[] = [];

  const emit = () => {
    const localDb = readLocalDb();
    const prefix = `${uid}::`;
    const deletedQIds = localDb.deletedIds.revisionVault
      .filter((k) => k.startsWith(prefix))
      .map((k) => k.slice(prefix.length));
    const merged = mergeByIdWithTombstones({
      remoteItems: latestRemote,
      localItems: Object.values(localDb.revisionVault[uid] ?? {}),
      deletedIds: deletedQIds,
      getId: (item) => item.questionId || item.id,
    });
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = query(collection(db, 'students', uid, 'revisionVault'), where('uid', '==', uid));
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RevisionItemDoc, 'id'>) }));
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, path);
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export async function updateRevisionItem(
  uid: string,
  questionId: string,
  patch: Partial<
    Pick<
      RevisionItemDoc,
      | 'mastered'
      | 'aiDeepNote'
      | 'nextReviewAtMs'
      | 'intervalDays'
      | 'easeFactor'
      | 'repetitionCount'
      | 'mistakeTag'
    >
  >
): Promise<void> {
  const nowMs = Date.now();
  const cleanNote = patch.aiDeepNote !== undefined ? patch.aiDeepNote.slice(0, 6000) : undefined;
  const applyLocal = () => {
    mutateLocalDb((draft) => {
      if (!draft.revisionVault[uid]) draft.revisionVault[uid] = {};
      const existing = draft.revisionVault[uid][questionId] ?? {
        id: questionId,
        uid,
        questionId,
        testId: 'vault',
        testTitle: 'Revision Vault',
        subject: 'quant' as SubjectKey,
        lastSelectedIndex: -1,
        mastered: false,
      };
      draft.revisionVault[uid][questionId] = {
        ...existing,
        ...(patch.mastered !== undefined ? { mastered: patch.mastered } : {}),
        ...(cleanNote !== undefined ? { aiDeepNote: cleanNote } : {}),
        ...(patch.nextReviewAtMs !== undefined ? { nextReviewAtMs: patch.nextReviewAtMs } : {}),
        ...(patch.intervalDays !== undefined ? { intervalDays: patch.intervalDays } : {}),
        ...(patch.easeFactor !== undefined ? { easeFactor: patch.easeFactor } : {}),
        ...(patch.repetitionCount !== undefined ? { repetitionCount: patch.repetitionCount } : {}),
        ...(patch.mistakeTag !== undefined ? { mistakeTag: patch.mistakeTag } : {}),
        updatedAt: nowMs,
      };
    });
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      await updateDoc(doc(db, 'students', uid, 'revisionVault', questionId), {
        ...patch,
        ...(cleanNote !== undefined ? { aiDeepNote: cleanNote } : {}),
        updatedAt: serverTimestamp(),
      });
      applyLocal();
    },
    applyLocal,
    op: { entity: 'revisionItem', uid, docId: questionId },
  });
}

export async function deleteRevisionItem(uid: string, questionId: string): Promise<void> {
  const tombKey = `${uid}::${questionId}`;
  const applyLocal = () => {
    mutateLocalDb((draft) => {
      if (draft.revisionVault[uid]) {
        delete draft.revisionVault[uid][questionId];
      }
      draft.deletedIds.revisionVault = addTombstone(draft.deletedIds.revisionVault, tombKey);
    });
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      await deleteDoc(doc(db, 'students', uid, 'revisionVault', questionId));
      applyLocal();
    },
    applyLocal,
    op: { entity: 'revisionItemDelete', uid, docId: questionId },
  });
}

// --- Tasks & XP Ledger ---

export function subscribeTasks(onChange: (tasks: CohortTaskDoc[]) => void): Unsubscribe {
  const path = 'tasks';
  const starterTasks = getNormalizedStarterTasks();
  let latestRemote: CohortTaskDoc[] = [];

  const emit = () => {
    const localDb = readLocalDb();
    const starterAndRemote = mergeByIdWithTombstones({
      remoteItems: starterTasks,
      localItems: latestRemote,
      deletedIds: localDb.deletedIds.tasks,
      getId: (t) => t.id,
    });
    const merged = mergeByIdWithTombstones({
      remoteItems: starterAndRemote,
      localItems: Object.values(localDb.tasks),
      deletedIds: localDb.deletedIds.tasks,
      getId: (t) => t.id,
    });
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = query(collection(db, 'tasks'), where('active', 'in', [true, false]));
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CohortTaskDoc, 'id'>) }));
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, path);
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export async function createCohortTask(
  input: Omit<CohortTaskDoc, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const id = makeId('task');
  const nowMs = Date.now();
  const localTask: CohortTaskDoc = {
    id,
    title: input.title.trim().slice(0, 120),
    description: input.description.trim().slice(0, 500),
    targetTests: Math.max(1, Math.min(50, Math.round(input.targetTests))),
    targetSubject: input.targetSubject,
    bonusXp: Math.max(1, Math.min(2000, Number(input.bonusXp))),
    dueDate: input.dueDate.slice(0, 32),
    active: Boolean(input.active),
    createdAt: nowMs,
    updatedAt: nowMs,
  };

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      draft.deletedIds.tasks = removeTombstone(draft.deletedIds.tasks, id);
      draft.tasks[id] = localTask;
    });
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      await setDoc(doc(db, 'tasks', id), {
        title: localTask.title,
        description: localTask.description,
        targetTests: localTask.targetTests,
        targetSubject: localTask.targetSubject,
        bonusXp: localTask.bonusXp,
        dueDate: localTask.dueDate,
        active: localTask.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      applyLocal();
    },
    applyLocal,
    op: { entity: 'task', docId: id },
  });
}

export async function toggleCohortTask(taskId: string, active: boolean): Promise<void> {
  const starterMatch = getNormalizedStarterTasks().find((t) => t.id === taskId);
  const nowMs = Date.now();
  const applyLocal = () => {
    mutateLocalDb((draft) => {
      const base = draft.tasks[taskId] ?? starterMatch;
      if (base) {
        draft.tasks[taskId] = {
          ...base,
          active: Boolean(active),
          updatedAt: nowMs,
        };
      }
    });
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      await updateDoc(doc(db, 'tasks', taskId), {
        active,
        updatedAt: serverTimestamp(),
      });
      applyLocal();
    },
    applyLocal,
    op: { entity: 'task', docId: taskId },
  });
}

export async function deleteCohortTask(taskId: string): Promise<void> {
  const applyLocal = () => {
    mutateLocalDb((draft) => {
      delete draft.tasks[taskId];
      draft.deletedIds.tasks = addTombstone(draft.deletedIds.tasks, taskId);
    });
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      await deleteDoc(doc(db, 'tasks', taskId));
      applyLocal();
    },
    applyLocal,
    op: { entity: 'taskDelete', docId: taskId },
  });
}

export function subscribeXpLedger(
  uid: string | null,
  onChange: (entries: XpLedgerEntryDoc[]) => void
): Unsubscribe {
  const path = 'xpLedger';
  let latestRemote: XpLedgerEntryDoc[] = [];

  const emit = () => {
    const localDb = readLocalDb();
    const localList = Object.values(localDb.xpLedger).filter((entry) => (uid ? entry.uid === uid : true));
    const merged = mergeByIdWithTombstones({
      remoteItems: latestRemote,
      localItems: localList,
      getId: (e) => e.id,
    }).sort((a, b) => extractCreatedOrUpdatedMs(b.createdAt) - extractCreatedOrUpdatedMs(a.createdAt));
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = uid
    ? query(collection(db, 'xpLedger'), where('uid', '==', uid))
    : query(
        collection(db, 'xpLedger'),
        where('sourceType', 'in', ['test', 'task', 'admin', 'quiz_reward'])
      );
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<XpLedgerEntryDoc, 'id'>) }));
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, path);
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export async function claimTaskBonusXp(params: {
  uid: string;
  studentName: string;
  task: CohortTaskDoc;
  currentLeaderboard: LeaderboardEntry;
  activityMultiplier?: number;
  activityTierLabel?: string;
}): Promise<number> {
  const {
    uid,
    studentName,
    task,
    currentLeaderboard,
    activityMultiplier = 1,
    activityTierLabel,
  } = params;
  const finalBonusXp = applyActivityMultiplier(task.bonusXp, activityMultiplier);
  const ledgerId = `xp_task_${uid}_${task.id}`.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);

  const localExisting = readLocalDb().xpLedger[ledgerId];
  if (localExisting) {
    return localExisting.deltaXp ?? finalBonusXp;
  }

  if (!isFirestoreQuotaExceeded()) {
    try {
      const existingLedger = await getDoc(doc(db, 'xpLedger', ledgerId));
      if (existingLedger.exists()) {
        return (existingLedger.data() as XpLedgerEntryDoc).deltaXp ?? finalBonusXp;
      }
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    }
  }

  if (!task.active || isTaskExpired(task)) {
    throw new DomainValidationError(
      'This cohort mission has expired or been paused by Super Admin.'
    );
  }

  let remoteAttempts: TestAttemptDoc[] = [];
  if (!isFirestoreQuotaExceeded()) {
    try {
      const attemptsSnap = await getDocs(query(collection(db, 'attempts'), where('uid', '==', uid)));
      remoteAttempts = attemptsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<TestAttemptDoc, 'id'>),
      }));
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    }
  }
  const studentAttempts = mergeByIdWithTombstones({
    remoteItems: remoteAttempts,
    localItems: Object.values(readLocalDb().attempts).filter((a) => a.uid === uid),
    getId: (a) => a.id,
  });
  const prog = computeTaskProgress(task, studentAttempts);
  if (!prog.isEligible) {
    throw new DomainValidationError(
      `Complete ${prog.targetCount} unique qualifying mock tests (≥60% correct answers) before claiming this reward.`
    );
  }

  const multTag =
    activityMultiplier !== 1
      ? ` (${activityMultiplier}x ${activityTierLabel ?? 'Activity'})`
      : '';
  const clampedBonus = Math.max(1, Math.min(5000, finalBonusXp));
  const nowMs = Date.now();
  const ledgerDoc: XpLedgerEntryDoc = {
    id: ledgerId,
    uid,
    studentName: studentName.slice(0, 80),
    deltaXp: clampedBonus,
    reason: `Task Completed: ${task.title}${multTag}`.slice(0, 200),
    sourceType: 'task',
    refId: task.id,
    createdBy: uid,
    createdAt: nowMs,
  };

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      draft.xpLedger[ledgerId] = ledgerDoc;
      const baseLb = draft.leaderboard[uid] ?? currentLeaderboard;
      draft.leaderboard[uid] = {
        uid,
        displayName: studentName.slice(0, 80),
        targetPost: baseLb.targetPost.slice(0, 80),
        cohortId: 'ssc_cgl_vip',
        totalXp: Math.min(1000000, (baseLb.totalXp ?? 0) + clampedBonus),
        testsAttempted: baseLb.testsAttempted ?? 0,
        bestScore: baseLb.bestScore ?? 0,
        avgAccuracy: baseLb.avgAccuracy ?? 0,
        totalTimeSec: baseLb.totalTimeSec ?? 0,
        updatedAt: nowMs,
      };
      queuePendingSyncOp(draft, { entity: 'leaderboard', docId: uid });
    });
    return clampedBonus;
  };

  return executeWriteWithLocalFallback({
    tryRemote: async () => {
      const lbRef = doc(db, 'leaderboard', uid);
      const lbSnap = await getDoc(lbRef);
      const batch = writeBatch(db);
      batch.set(doc(db, 'xpLedger', ledgerId), {
        uid: ledgerDoc.uid,
        studentName: ledgerDoc.studentName,
        deltaXp: ledgerDoc.deltaXp,
        reason: ledgerDoc.reason,
        sourceType: ledgerDoc.sourceType,
        refId: ledgerDoc.refId,
        createdBy: ledgerDoc.createdBy,
        createdAt: serverTimestamp(),
      });

      if (lbSnap.exists()) {
        const latestTotal = (lbSnap.data() as LeaderboardEntry).totalXp ?? currentLeaderboard.totalXp;
        batch.update(lbRef, {
          totalXp: Math.min(1000000, latestTotal + clampedBonus),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(lbRef, {
          uid,
          displayName: studentName.slice(0, 80),
          targetPost: currentLeaderboard.targetPost.slice(0, 80),
          cohortId: 'ssc_cgl_vip',
          totalXp: clampedBonus,
          testsAttempted: 0,
          bestScore: 0,
          avgAccuracy: 0,
          totalTimeSec: 0,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      mutateLocalDb((draft) => {
        draft.xpLedger[ledgerId] = ledgerDoc;
        const baseLb = draft.leaderboard[uid] ?? currentLeaderboard;
        draft.leaderboard[uid] = {
          ...baseLb,
          totalXp: Math.min(1000000, (baseLb.totalXp ?? 0) + clampedBonus),
          updatedAt: nowMs,
        };
      });
      return clampedBonus;
    },
    applyLocal,
    op: { entity: 'xpLedger', docId: ledgerId },
  });
}

export async function adminAdjustLeaderboardXp(params: {
  adminUid: string;
  targetEntry: LeaderboardEntry;
  deltaXp: number;
  reason: string;
}): Promise<void> {
  const { adminUid, targetEntry, deltaXp, reason } = params;
  const cleanReason = reason.trim().slice(0, 200);
  if (cleanReason.length < 2) {
    throw new DomainValidationError('Adjustment reason must be at least 2 characters.');
  }
  const safeDelta = Math.max(-5000, Math.min(5000, Math.round(deltaXp)));
  if (safeDelta === 0) {
    throw new DomainValidationError('XP adjustment delta must be non-zero (between -5000 and +5000).');
  }
  const nextTotalXp = Math.max(-10000, Math.min(1000000, targetEntry.totalXp + safeDelta));
  const ledgerId = makeId('xp_adj');
  const nowMs = Date.now();
  const ledgerDoc: XpLedgerEntryDoc = {
    id: ledgerId,
    uid: targetEntry.uid,
    studentName: targetEntry.displayName.slice(0, 80),
    deltaXp: safeDelta,
    reason: cleanReason,
    sourceType: 'admin',
    refId: `adj_${nowMs}`,
    createdBy: adminUid,
    createdAt: nowMs,
  };

  const applyLocal = (queueLbSync: boolean) => {
    mutateLocalDb((draft) => {
      draft.xpLedger[ledgerId] = ledgerDoc;
      draft.leaderboard[targetEntry.uid] = {
        ...targetEntry,
        totalXp: nextTotalXp,
        updatedAt: nowMs,
      };
      if (queueLbSync) {
        queuePendingSyncOp(draft, { entity: 'leaderboard', docId: targetEntry.uid });
      }
    });
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      const batch = writeBatch(db);
      batch.update(doc(db, 'leaderboard', targetEntry.uid), {
        totalXp: nextTotalXp,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'xpLedger', ledgerId), {
        uid: ledgerDoc.uid,
        studentName: ledgerDoc.studentName,
        deltaXp: ledgerDoc.deltaXp,
        reason: ledgerDoc.reason,
        sourceType: ledgerDoc.sourceType,
        refId: ledgerDoc.refId,
        createdBy: ledgerDoc.createdBy,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      applyLocal(false);
    },
    applyLocal: () => applyLocal(true),
    op: { entity: 'xpLedger', docId: ledgerId },
  });
}

export async function fetchAllLeaderboardForExport(): Promise<LeaderboardEntry[]> {
  let remoteItems: LeaderboardEntry[] = [];
  if (!isFirestoreQuotaExceeded()) {
    try {
      const q = query(collection(db, 'leaderboard'), where('cohortId', '==', 'ssc_cgl_vip'));
      const snap = await getDocs(q);
      remoteItems = snap.docs.map((d) => d.data() as LeaderboardEntry);
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    }
  }
  return mergeByIdWithTombstones({
    remoteItems,
    localItems: Object.values(readLocalDb().leaderboard),
    getId: (entry) => entry.uid,
  });
}

export async function seedStarterPackToFirestore(adminUid: string): Promise<{
  questionsAdded: number;
  testsAdded: number;
  tasksAdded: number;
}> {
  mutateLocalDb((draft) => {
    for (const q of STARTER_QUESTIONS) {
      draft.deletedIds.questions = removeTombstone(draft.deletedIds.questions, q.seedId);
    }
    for (const t of STARTER_TESTS) {
      draft.deletedIds.tests = removeTombstone(draft.deletedIds.tests, t.seedId);
    }
    for (const task of STARTER_TASKS) {
      draft.deletedIds.tasks = removeTombstone(draft.deletedIds.tasks, task.seedId);
    }
  });

  if (isFirestoreQuotaExceeded()) {
    return { questionsAdded: 0, testsAdded: 0, tasksAdded: 0 };
  }
  let questionsAdded = 0;
  let testsAdded = 0;
  let tasksAdded = 0;

  try {
    // 1. Ensure default scoring config exists
    const scoringSnap = await getDoc(doc(db, 'settings', 'scoring'));
    if (!scoringSnap.exists()) {
      await setDoc(doc(db, 'settings', 'scoring'), {
        pointsPerCorrect: DEFAULT_SCORING_CONFIG.pointsPerCorrect,
        negativeMarks: DEFAULT_SCORING_CONFIG.negativeMarks,
        xpAttemptBase: DEFAULT_SCORING_CONFIG.xpAttemptBase,
        xpPerCorrect: DEFAULT_SCORING_CONFIG.xpPerCorrect,
        xpAccuracyThreshold: DEFAULT_SCORING_CONFIG.xpAccuracyThreshold,
        xpAccuracyBonus: DEFAULT_SCORING_CONFIG.xpAccuracyBonus,
        updatedAt: serverTimestamp(),
      });
    }

    // 2. Check existing questions, tests, and tasks in parallel
    const [qSnaps, tSnaps, taskSnaps] = await Promise.all([
      Promise.all(STARTER_QUESTIONS.map((item) => getDoc(doc(db, 'questions', item.seedId)))),
      Promise.all(STARTER_TESTS.map((t) => getDoc(doc(db, 'tests', t.seedId)))),
      Promise.all(STARTER_TASKS.map((task) => getDoc(doc(db, 'tasks', task.seedId)))),
    ]);

    const pendingWrites: Array<{ ref: ReturnType<typeof doc>; payload: Record<string, unknown> }> = [];

    STARTER_QUESTIONS.forEach((item, idx) => {
      if (!qSnaps[idx].exists()) {
        const payload: Record<string, unknown> = {
          subject: item.subject,
          topic: item.topic.slice(0, 80),
          difficulty: item.difficulty,
          source: item.source.slice(0, 64),
          questionEn: item.questionEn.slice(0, 2000),
          optionsEn: item.optionsEn.map((o) => o.slice(0, 500)),
          correctIndex: item.correctIndex,
          createdBy: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (item.yearTag) payload.yearTag = item.yearTag.slice(0, 40);
        if (item.questionHi) payload.questionHi = item.questionHi.slice(0, 2000);
        if (item.optionsHi && item.optionsHi.length === 4) {
          payload.optionsHi = item.optionsHi.map((o) => o.slice(0, 500));
        }
        if (item.explanationEn) payload.explanationEn = item.explanationEn.slice(0, 3000);
        if (item.explanationHi) payload.explanationHi = item.explanationHi.slice(0, 3000);
        pendingWrites.push({ ref: doc(db, 'questions', item.seedId), payload });
        questionsAdded += 1;
      }
    });

    STARTER_TESTS.forEach((t, idx) => {
      if (!tSnaps[idx].exists()) {
        pendingWrites.push({
          ref: doc(db, 'tests', t.seedId),
          payload: {
            title: t.title.slice(0, 120),
            subjectScope: t.subjectScope,
            durationMinutes: t.durationMinutes,
            positiveMarks: t.positiveMarks,
            negativeMarks: t.negativeMarks,
            questionIds: t.questionSeedIds,
            questionCount: t.questionSeedIds.length,
            published: true,
            createdBy: adminUid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        });
        testsAdded += 1;
      }
    });

    STARTER_TASKS.forEach((task, idx) => {
      if (!taskSnaps[idx].exists()) {
        pendingWrites.push({
          ref: doc(db, 'tasks', task.seedId),
          payload: {
            title: task.title.slice(0, 120),
            description: task.description.slice(0, 500),
            targetTests: task.targetTests,
            targetSubject: task.targetSubject,
            bonusXp: task.bonusXp,
            dueDate: task.dueDate,
            active: task.active,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        });
        tasksAdded += 1;
      }
    });

    for (let i = 0; i < pendingWrites.length; i += 350) {
      const batch = writeBatch(db);
      for (const w of pendingWrites.slice(i, i + 350)) {
        batch.set(w.ref, w.payload);
      }
      await batch.commit();
    }

    return { questionsAdded, testsAdded, tasksAdded };
  } catch (err) {
    if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return { questionsAdded: 0, testsAdded: 0, tasksAdded: 0 };
    }
    throw err;
  }
}

// --- Live Presence & Camera Proctoring (WebRTC + Snapshot Fallback) ---

export async function upsertStudentPresence(params: {
  uid: string;
  displayName: string;
  loginId: string;
  status: PresenceStatus;
  cameraState: CameraState;
  currentTestId?: string;
  currentTestTitle?: string;
  questionIndex: number;
  totalQuestions: number;
  tabSwitchCount: number;
  lastSeenMs: number;
  snapshotDataUrl?: string;
  snapshotAtMs?: number;
}): Promise<void> {
  if (
    params.uid === ADMIN_PREVIEW_UID ||
    !isRealCohortStudentUid(params.uid) ||
    isFirestoreQuotaExceeded()
  ) {
    return;
  }
  const path = `presence/${params.uid}`;
  try {
    const payload: Record<string, unknown> = {
      uid: params.uid,
      displayName: (params.displayName || 'Student').slice(0, 80),
      loginId: (params.loginId || params.uid).slice(0, 120),
      status: params.status,
      cameraState: params.cameraState,
      questionIndex: Math.max(0, Math.min(200, Math.round(params.questionIndex))),
      totalQuestions: Math.max(0, Math.min(200, Math.round(params.totalQuestions))),
      tabSwitchCount: Math.max(0, Math.min(1000, Math.round(params.tabSwitchCount))),
      lastSeenMs: Math.max(0, params.lastSeenMs),
      updatedAt: serverTimestamp(),
    };
    if (params.currentTestId) {
      payload.currentTestId = params.currentTestId.slice(0, 128);
    }
    if (params.currentTestTitle) {
      payload.currentTestTitle = params.currentTestTitle.slice(0, 120);
    }
    if (params.snapshotDataUrl && params.snapshotDataUrl.length <= 79_000) {
      payload.snapshotDataUrl = params.snapshotDataUrl;
      payload.snapshotAtMs = params.snapshotAtMs ?? Date.now();
    }
    await raceWithWriteTimeout(setDoc(doc(db, 'presence', params.uid), payload));
  } catch (err) {
    if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return;
    }
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeAllPresence(
  onChange: (presences: StudentPresenceDoc[]) => void
): Unsubscribe {
  const path = 'presence';
  const q = query(
    collection(db, 'presence'),
    where('status', 'in', ['online', 'in_exam', 'offline'])
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs
          .map((d) => d.data() as StudentPresenceDoc)
          .filter((p) => isRealCohortStudentUid(p.uid))
      );
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, path);
      onChange([]);
    }
  );
}

export function subscribeProctorRoom(
  uid: string,
  onChange: (room: ProctorRoomDoc | null) => void
): Unsubscribe {
  const path = `proctorRooms/${uid}`;
  return onSnapshot(
    doc(db, 'proctorRooms', uid),
    (snap) => {
      onChange(snap.exists() ? (snap.data() as ProctorRoomDoc) : null);
    },
    (err) => {
      handleSubscriptionError(err, OperationType.GET, path);
    }
  );
}

export async function requestProctorWatch(uid: string, adminId: string): Promise<string> {
  const sessionId = makeId('proctor');
  if (isFirestoreQuotaExceeded()) return sessionId;
  const path = `proctorRooms/${uid}`;
  try {
    await raceWithWriteTimeout(
      setDoc(doc(db, 'proctorRooms', uid), {
        uid,
        sessionId,
        status: 'requested',
        requestedBy: adminId.slice(0, 128),
        updatedAt: serverTimestamp(),
      })
    );
    return sessionId;
  } catch (err) {
    if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return sessionId;
    }
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function endProctorWatch(uid: string, _sessionId: string): Promise<void> {
  if (isFirestoreQuotaExceeded()) return;
  const path = `proctorRooms/${uid}`;
  try {
    // Hard Deletion Policy: physically delete temporary WebRTC signaling doc and ICE candidates
    // instead of leaving an inactive `status: 'ended'` document behind.
    const candsSnap = await getDocs(
      query(
        collection(db, 'proctorRooms', uid, 'candidates'),
        where('sender', 'in', ['student', 'admin'])
      )
    ).catch(() => null);
    const batch = writeBatch(db);
    if (candsSnap) {
      for (const c of candsSnap.docs) {
        batch.delete(c.ref);
      }
    }
    batch.delete(doc(db, 'proctorRooms', uid));
    await raceWithWriteTimeout(batch.commit());
  } catch (err) {
    if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return;
    }
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function publishProctorOffer(
  uid: string,
  sessionId: string,
  offerSdp: string
): Promise<void> {
  if (isFirestoreQuotaExceeded()) return;
  const path = `proctorRooms/${uid}`;
  try {
    await raceWithWriteTimeout(
      setDoc(doc(db, 'proctorRooms', uid), {
        uid,
        sessionId,
        status: 'offer_ready',
        offerSdp: offerSdp.slice(0, 20000),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return;
    }
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function publishProctorAnswer(
  uid: string,
  sessionId: string,
  offerSdp: string,
  answerSdp: string
): Promise<void> {
  if (isFirestoreQuotaExceeded()) return;
  const path = `proctorRooms/${uid}`;
  try {
    await raceWithWriteTimeout(
      setDoc(doc(db, 'proctorRooms', uid), {
        uid,
        sessionId,
        status: 'connected',
        offerSdp: offerSdp.slice(0, 20000),
        answerSdp: answerSdp.slice(0, 20000),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return;
    }
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function addProctorCandidate(
  uid: string,
  sessionId: string,
  sender: 'student' | 'admin',
  candidateJson: string
): Promise<void> {
  if (isFirestoreQuotaExceeded()) return;
  const candId = makeId(sender === 'student' ? 'cs' : 'ca');
  const path = `proctorRooms/${uid}/candidates/${candId}`;
  try {
    await raceWithWriteTimeout(
      setDoc(doc(db, 'proctorRooms', uid, 'candidates', candId), {
        sessionId,
        sender,
        candidateJson: candidateJson.slice(0, 4000),
        createdAt: serverTimestamp(),
      })
    );
  } catch (err) {
    if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return;
    }
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeProctorCandidates(
  uid: string,
  sessionId: string,
  senderFilter: 'student' | 'admin',
  onCandidate: (cand: ProctorCandidateDoc) => void
): Unsubscribe {
  const path = `proctorRooms/${uid}/candidates`;
  const seen = new Set<string>();
  const q = query(
    collection(db, 'proctorRooms', uid, 'candidates'),
    where('sender', '==', senderFilter)
  );
  return onSnapshot(
    q,
    (snap) => {
      for (const d of snap.docs) {
        if (seen.has(d.id)) continue;
        const data = d.data() as Omit<ProctorCandidateDoc, 'id'>;
        if (data.sessionId === sessionId) {
          seen.add(d.id);
          onCandidate({ id: d.id, ...data });
        }
      }
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

// --- Student Attendance & Study Session Logs ---

export async function startStudentSessionLog(params: {
  uid: string;
  displayName: string;
  loginId: string;
  lastActivityTitle?: string;
}): Promise<string> {
  if (params.uid === ADMIN_PREVIEW_UID || !isRealCohortStudentUid(params.uid)) {
    return 'preview_session';
  }
  const sessionId = makeId(`sess_${params.uid}`).slice(0, 128);
  const now = Date.now();
  const localDoc: StudentSessionLogDoc = {
    id: sessionId,
    uid: params.uid,
    displayName: (params.displayName || 'Student').slice(0, 80),
    loginId: (params.loginId || params.uid).slice(0, 120),
    status: 'active',
    loginAtMs: now,
    lastActiveAtMs: now,
    logoutAtMs: 0,
    activeDurationSec: 0,
    testsCompleted: 0,
    questionsAttempted: 0,
    subjectsStudied: [],
    lastActivityTitle: (params.lastActivityTitle || 'Student Dashboard').slice(0, 120),
    createdAt: now,
    updatedAt: now,
  };

  mutateLocalDb((draft) => {
    draft.sessionLogs[sessionId] = localDoc;
  });

  if (isFirestoreQuotaExceeded()) {
    return `local_${sessionId}`;
  }

  try {
    await raceWithWriteTimeout(
      setDoc(doc(db, 'sessionLogs', sessionId), {
        uid: localDoc.uid,
        displayName: localDoc.displayName,
        loginId: localDoc.loginId,
        status: localDoc.status,
        loginAtMs: localDoc.loginAtMs,
        lastActiveAtMs: localDoc.lastActiveAtMs,
        logoutAtMs: localDoc.logoutAtMs,
        activeDurationSec: localDoc.activeDurationSec,
        testsCompleted: localDoc.testsCompleted,
        questionsAttempted: localDoc.questionsAttempted,
        subjectsStudied: localDoc.subjectsStudied,
        lastActivityTitle: localDoc.lastActivityTitle,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return sessionId;
  } catch (err) {
    if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return `local_${sessionId}`;
    }
    handleFirestoreError(err, OperationType.CREATE, `sessionLogs/${sessionId}`);
  }
}

export async function updateStudentSessionLog(params: {
  sessionId: string;
  status: 'active' | 'ended';
  activeDurationSec: number;
  testsCompleted: number;
  questionsAttempted: number;
  subjectsStudied: SubjectKey[];
  lastActivityTitle: string;
  logoutAtMs?: number;
}): Promise<void> {
  if (!params.sessionId || params.sessionId === 'preview_session') return;
  const cleanId = params.sessionId.startsWith('local_')
    ? params.sessionId.slice('local_'.length)
    : params.sessionId;
  const now = Date.now();
  const patch = {
    status: params.status,
    lastActiveAtMs: now,
    logoutAtMs: params.status === 'ended' ? (params.logoutAtMs ?? now) : 0,
    activeDurationSec: Math.max(0, Math.min(86400, Math.round(params.activeDurationSec))),
    testsCompleted: Math.max(0, Math.min(500, Math.round(params.testsCompleted))),
    questionsAttempted: Math.max(0, Math.min(5000, Math.round(params.questionsAttempted))),
    subjectsStudied: Array.from(new Set(params.subjectsStudied)).slice(0, 4),
    lastActivityTitle: (params.lastActivityTitle || 'Student Dashboard').slice(0, 120),
  };

  mutateLocalDb((draft) => {
    const prev = draft.sessionLogs[cleanId];
    if (prev) {
      draft.sessionLogs[cleanId] = {
        ...prev,
        ...patch,
        updatedAt: now,
      };
    }
  });

  if (params.sessionId.startsWith('local_') || isFirestoreQuotaExceeded()) {
    return;
  }

  try {
    await raceWithWriteTimeout(
      updateDoc(doc(db, 'sessionLogs', cleanId), {
        ...patch,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return;
    }
    handleFirestoreError(err, OperationType.UPDATE, `sessionLogs/${cleanId}`);
  }
}

export function subscribeSessionLogs(
  uid: string | null,
  onChange: (logs: StudentSessionLogDoc[]) => void
): Unsubscribe {
  const path = 'sessionLogs';
  let latestRemote: StudentSessionLogDoc[] = [];

  const emit = () => {
    const localDb = readLocalDb();
    const localLogs = Object.values(localDb.sessionLogs).filter((l) => (uid ? l.uid === uid : true));
    const merged = mergeByIdWithTombstones({
      remoteItems: latestRemote,
      localItems: localLogs,
      getId: (l) => l.id,
    })
      .filter((l) => isRealCohortStudentUid(l.uid))
      .sort((a, b) => (b.loginAtMs || 0) - (a.loginAtMs || 0));
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = uid
    ? query(collection(db, 'sessionLogs'), where('uid', '==', uid))
    : query(collection(db, 'sessionLogs'), where('status', 'in', ['active', 'ended']));
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<StudentSessionLogDoc, 'id'>),
      }));
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, path);
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

// --- Zero-Effort Auto Daily Mock & Adaptive Smart Practice / Revision Re-Test ---

export async function createSmartPracticeTest(params: {
  uid: string;
  title: string;
  subjectScope: 'full' | SubjectKey;
  questionIds: string[];
  durationMinutes: number;
  scoringConfig: ScoringConfig;
  published?: boolean;
  examMode?: 'standard' | 'tier1_sectional';
  topicTag?: string;
  sectionOrder?: SubjectKey[];
  sectionDurationSec?: number;
  sectionDurationsSec?: Partial<Record<SubjectKey, number>>;
  assessmentType?: AssessmentKind;
  cameraPolicy?: CameraPolicy;
  examTier?: ExamTier;
  expiresAtMs?: number;
  fixedId?: string;
}): Promise<MockTestDoc> {
  const testId = (params.fixedId || makeId(`prac_${params.uid}`)).slice(0, 128);
  const cleanQIds = Array.from(new Set(params.questionIds)).slice(0, 100);
  if (cleanQIds.length === 0) {
    throw new DomainValidationError('No qualifying questions found for this practice set.');
  }
  const durationMinutes = Math.max(1, Math.min(240, Math.round(params.durationMinutes)));
  const title = params.title.trim().slice(0, 120) || 'Adaptive Practice Set';
  const cleanTopicTag = params.topicTag?.trim().slice(0, 80);
  const nowMs = Date.now();

  const localTest: MockTestDoc = {
    id: testId,
    title,
    subjectScope: params.subjectScope,
    durationMinutes,
    positiveMarks: Number(params.scoringConfig.pointsPerCorrect),
    negativeMarks: Number(params.scoringConfig.negativeMarks),
    questionIds: cleanQIds,
    questionCount: cleanQIds.length,
    published: Boolean(params.published ?? false),
    ...(params.examMode ? { examMode: params.examMode } : {}),
    ...(params.examTier ? { examTier: params.examTier } : {}),
    ...(typeof params.expiresAtMs === 'number' ? { expiresAtMs: params.expiresAtMs } : {}),
    ...(cleanTopicTag ? { topicTag: cleanTopicTag } : {}),
    ...(params.sectionOrder ? { sectionOrder: params.sectionOrder.slice(0, 4) } : {}),
    ...(typeof params.sectionDurationSec === 'number'
      ? { sectionDurationSec: Math.max(60, Math.min(7200, Math.round(params.sectionDurationSec))) }
      : {}),
    ...(params.sectionDurationsSec ? { sectionDurationsSec: params.sectionDurationsSec } : {}),
    ...(params.assessmentType ? { assessmentType: params.assessmentType } : {}),
    ...(params.cameraPolicy ? { cameraPolicy: params.cameraPolicy } : {}),
    createdBy: params.uid,
    createdAt: nowMs,
    updatedAt: nowMs,
  };

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      draft.deletedIds.tests = removeTombstone(draft.deletedIds.tests, testId);
      draft.tests[testId] = localTest;
    });
    return localTest;
  };

  return executeWriteWithLocalFallback({
    tryRemote: async () => {
      await setDoc(doc(db, 'tests', testId), {
        title: localTest.title,
        subjectScope: localTest.subjectScope,
        durationMinutes: localTest.durationMinutes,
        positiveMarks: localTest.positiveMarks,
        negativeMarks: localTest.negativeMarks,
        questionIds: localTest.questionIds,
        questionCount: localTest.questionCount,
        published: localTest.published,
        ...(localTest.examMode ? { examMode: localTest.examMode } : {}),
        ...(localTest.examTier ? { examTier: localTest.examTier } : {}),
        ...(typeof localTest.expiresAtMs === 'number' ? { expiresAtMs: localTest.expiresAtMs } : {}),
        ...(localTest.topicTag ? { topicTag: localTest.topicTag } : {}),
        ...(localTest.sectionOrder ? { sectionOrder: localTest.sectionOrder } : {}),
        ...(typeof localTest.sectionDurationSec === 'number'
          ? { sectionDurationSec: localTest.sectionDurationSec }
          : {}),
        createdBy: localTest.createdBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return applyLocal();
    },
    applyLocal,
    op: { entity: 'test', docId: testId },
  });
}

function inferSubjectForTopic(topic: string, matched: QuestionDoc[]): SubjectKey {
  const fromCatalog = resolveSyllabusChapter(topic);
  if (fromCatalog) return fromCatalog.subject;

  const lower = topic.toLowerCase();
  if (/history|polity|geo|econ|science|biology|physics|chem|static|art|award|current|article|constitution/.test(lower)) {
    return 'ga';
  }
  if (/vocab|synonym|antonym|idiom|grammar|tense|voice|narration|cloze|comprehension|error|spelling/.test(lower)) {
    return 'english';
  }
  if (/series|coding|analogy|syllogism|blood|dice|mirror|puzzle|venn|direction|non-verbal|reasoning/.test(lower)) {
    return 'reasoning';
  }
  if (/geom|trig|algebra|mensur|percent|profit|ratio|interest|time|speed|number|di|data|average|mixture|quant|math/.test(lower)) {
    return 'quant';
  }
  if (matched.length > 0) {
    return matched[0].subject;
  }
  return 'quant';
}

export async function createTier1FullMock(params: { uid: string }): Promise<MockTestDoc> {
  const allQuestions = await fetchAllQuestionsOnce();
  const assembled = assembleTier1Questions(allQuestions, `${params.uid}_${Date.now()}`);
  if (assembled.questionIds.length < 100) {
    throw new DomainValidationError(
      `Need at least 25 questions in each of the 4 subjects for Tier-I Full Mock (found ${assembled.questionIds.length}).`
    );
  }
  return createSmartPracticeTest({
    uid: params.uid,
    title: 'SSC CGL Tier-I Full Mock (100 Qs · 4x15m Sectional)',
    subjectScope: 'full',
    questionIds: assembled.questionIds,
    durationMinutes: TIER1_TOTAL_DURATION_MINUTES,
    scoringConfig: {
      ...DEFAULT_SCORING_CONFIG,
      pointsPerCorrect: TIER1_POSITIVE_MARKS,
      negativeMarks: TIER1_NEGATIVE_MARKS,
    },
    published: false,
    examMode: 'tier1_sectional',
    assessmentType: 'tier1_full_mock',
    sectionOrder: [...TIER1_SECTION_ORDER],
    sectionDurationSec: TIER1_SECTION_DURATION_SEC,
  });
}

export async function createTier2FullMock(params: {
  uid: string;
  preset?:
    | 'paper1_section1'
    | 'paper1_section2'
    | 'compact_100'
    | 'official_2026_paper1_merit'
    | 'paper2_statistics'
    | 'paper3_finance';
}): Promise<MockTestDoc> {
  const allQuestions = await fetchAllQuestionsOnce();
  const preset = params.preset ?? 'compact_100';

  if (preset === 'paper2_statistics' || preset === 'paper3_finance') {
    const paperTarget =
      preset === 'paper2_statistics' ? 'tier2_paper2_statistics' : 'tier2_paper3_finance';
    const picked = assembleTier2SpecializedPool(allQuestions, paperTarget, 100, `${params.uid}_${Date.now()}`);
    if (picked.length === 0) {
      throw new DomainValidationError(
        preset === 'paper2_statistics'
          ? 'No verified Tier-II Paper-II (Statistics) questions are available in the question bank yet.'
          : 'No verified Tier-II Paper-III (Finance & Economics) questions are available in the question bank yet.'
      );
    }
    const label =
      preset === 'paper2_statistics'
        ? `SSC CGL Tier-II Paper-II · Statistics (${picked.length} Qs · +2/-0.5)`
        : `SSC CGL Tier-II Paper-III · Finance & Economics (${picked.length} Qs · +2/-0.5)`;
    const subjectScope: SubjectKey = preset === 'paper2_statistics' ? 'quant' : 'ga';
    return createSmartPracticeTest({
      uid: params.uid,
      title: label,
      subjectScope,
      questionIds: picked.map((q) => q.id),
      durationMinutes: picked.length >= 100 ? 120 : Math.max(10, Math.ceil(picked.length * 1.2)),
      scoringConfig: {
        ...DEFAULT_SCORING_CONFIG,
        pointsPerCorrect: 2,
        negativeMarks: 0.5,
      },
      published: false,
      examMode: 'standard',
      assessmentType: 'tier2_full_mock',
    });
  }

  const assembled = assembleTier2Questions(allQuestions, `${params.uid}_${Date.now()}`, preset);

  if (preset === 'official_2026_paper1_merit') {
    if (!assembled.isComplete) {
      throw new DomainValidationError(
        `Official Tier-II Paper-I (130 Qs) needs 30 Quant, 30 Reasoning, 45 English, 25 GA (found ${assembled.countsBySubject.quant}Q, ${assembled.countsBySubject.reasoning}R, ${assembled.countsBySubject.english}E, ${assembled.countsBySubject.ga}GA).`
      );
    }
    return createSmartPracticeTest({
      uid: params.uid,
      title: 'SSC CGL 2026 Tier-II Paper-I Official Merit (130 Qs · 120m · +3/-1)',
      subjectScope: 'full',
      questionIds: assembled.questionIds,
      durationMinutes: 120,
      scoringConfig: {
        ...DEFAULT_SCORING_CONFIG,
        pointsPerCorrect: TIER2_POSITIVE_MARKS,
        negativeMarks: TIER2_NEGATIVE_MARKS,
      },
      published: false,
      examMode: 'tier1_sectional',
      assessmentType: 'tier2_full_mock',
      sectionOrder: [...TIER2_SECTION_ORDER],
      sectionDurationSec: 30 * 60,
      sectionDurationsSec: TIER2_OFFICIAL_2026_MODULE_DURATIONS_SEC,
    });
  }

  if (preset === 'paper1_section1') {
    if (assembled.questionIds.length < 60) {
      throw new DomainValidationError(
        `Tier-II Paper-I Section-I needs 30 verified Quant + 30 verified Reasoning questions (found ${assembled.countsBySubject.quant} Quant, ${assembled.countsBySubject.reasoning} Reasoning).`
      );
    }
    return createSmartPracticeTest({
      uid: params.uid,
      title: 'SSC CGL 2026 Tier-II Paper-I · Section-I (60 Qs · 60m · +3/-1)',
      subjectScope: 'full',
      questionIds: assembled.questionIds,
      durationMinutes: 60,
      scoringConfig: {
        ...DEFAULT_SCORING_CONFIG,
        pointsPerCorrect: TIER2_POSITIVE_MARKS,
        negativeMarks: TIER2_NEGATIVE_MARKS,
      },
      published: false,
      examMode: 'tier1_sectional',
      assessmentType: 'tier2_full_mock',
      sectionOrder: ['quant', 'reasoning'],
      sectionDurationSec: 30 * 60,
    });
  }

  if (preset === 'paper1_section2') {
    if (assembled.questionIds.length < 70) {
      throw new DomainValidationError(
        `Tier-II Paper-I Section-II needs 45 verified English + 25 verified GA questions (found ${assembled.countsBySubject.english} English, ${assembled.countsBySubject.ga} GA).`
      );
    }
    return createSmartPracticeTest({
      uid: params.uid,
      title: 'SSC CGL 2026 Tier-II Paper-I · Section-II (70 Qs · 60m · +3/-1)',
      subjectScope: 'full',
      questionIds: assembled.questionIds,
      durationMinutes: 60,
      scoringConfig: {
        ...DEFAULT_SCORING_CONFIG,
        pointsPerCorrect: TIER2_POSITIVE_MARKS,
        negativeMarks: TIER2_NEGATIVE_MARKS,
      },
      published: false,
      examMode: 'tier1_sectional',
      assessmentType: 'tier2_full_mock',
      sectionOrder: ['english', 'ga'],
      sectionDurationSec: 40 * 60,
      sectionDurationsSec: { english: 40 * 60, ga: 20 * 60 },
    });
  }

  if (assembled.questionIds.length < 100) {
    throw new DomainValidationError(
      `Need verified questions across all 4 Paper-I subjects for Tier-II Mock (found ${assembled.questionIds.length}/100 verified; unverified AI items are excluded).`
    );
  }
  return createSmartPracticeTest({
    uid: params.uid,
    title: 'SSC CGL 2026 Tier-II Paper-I Combined Sim (100 Qs · +3/-1)',
    subjectScope: 'full',
    questionIds: assembled.questionIds,
    durationMinutes: 100,
    scoringConfig: {
      ...DEFAULT_SCORING_CONFIG,
      pointsPerCorrect: TIER2_POSITIVE_MARKS,
      negativeMarks: TIER2_NEGATIVE_MARKS,
    },
    published: false,
    // Keep enum compatible with firestore.rules ('standard' | 'tier1_sectional')
    examMode: 'tier1_sectional',
    assessmentType: 'tier2_full_mock',
    sectionOrder: [...TIER2_SECTION_ORDER],
    sectionDurationSec: 25 * 60,
  });
}

export async function createSmartTopicTest(params: {
  uid: string;
  topicInput: string;
  subjectFilter?: 'all' | SubjectKey;
  questionCount: number;
  timeLimitMinutes: number;
  scoringConfig: ScoringConfig;
  allowBroadFallback?: boolean;
  confirmReducedCount?: boolean;
}): Promise<{ test: MockTestDoc; pyqCount: number; aiCount: number }> {
  const rawTopic = params.topicInput.trim().slice(0, 80);
  if (!rawTopic) {
    throw new DomainValidationError('Please select a Syllabus Topic from the dropdown to start.');
  }
  const subFilter = params.subjectFilter ?? 'all';
  const catalogMatch = findSyllabusChapterByValue(
    rawTopic,
    subFilter !== 'all' ? subFilter : undefined
  );
  const cleanTopic = (catalogMatch?.title || rawTopic).slice(0, 80);
  const requestedCount = Math.max(1, Math.min(50, Math.round(params.questionCount || 15)));
  const safeDuration = Math.max(1, Math.min(180, Math.round(params.timeLimitMinutes || requestedCount)));
  const needle = cleanTopic.toLowerCase();

  const subjectAliases: Record<string, SubjectKey> = {
    quant: 'quant',
    maths: 'quant',
    math: 'quant',
    mathematics: 'quant',
    reasoning: 'reasoning',
    english: 'english',
    ga: 'ga',
    gs: 'ga',
    gk: 'ga',
    'general awareness': 'ga',
    'general knowledge': 'ga',
    'gs / ga': 'ga',
  };
  const directSubjectMatch = subjectAliases[needle];
  const isBroadSubjectRequest = Boolean(directSubjectMatch) || isGenericGaTopicRequest(cleanTopic);
  const allowBroadFallback = params.allowBroadFallback === true;
  const targetSubject: SubjectKey =
    subFilter !== 'all'
      ? subFilter
      : catalogMatch?.subject ?? directSubjectMatch ?? inferSubjectForTopic(cleanTopic, []);

  // 1. Hybrid Router: General Awareness (GK/History/Polity/Geo/Science) NEVER calls Groq AI;
  // it fetches strictly from the verified local GK bank. Quant, Reasoning, and English use Groq AI.
  const aiIds: string[] = [];
  let staticGkIds: string[] = [];
  let lastAiError: string | null = null;
  const isGaRequest = isGeneralAwarenessSubjectOrTopic(targetSubject, cleanTopic);

  if (isGaRequest) {
    const staticSelection = fetchStrictStaticGKSelection(cleanTopic, requestedCount, {
      allowBroadFallback: allowBroadFallback || isBroadSubjectRequest,
    });
    staticGkIds = staticSelection.docs.map((q) => q.id);
  } else {
    let remainingToGen = requestedCount;
    while (remainingToGen > 0) {
      const batchSize = Math.min(15, remainingToGen);
      try {
        const data = await aiGenerateQuestions({
          subject: targetSubject,
          topic: cleanTopic,
          difficulty: 'medium',
          count: batchSize,
          timeoutMs: 60_000,
        });
        const generated = Array.isArray(data.questions) ? data.questions : [];
        if (generated.length === 0) {
          lastAiError = 'AI generator returned 0 questions for this topic.';
          break;
        }
        const saved = await addQuestionsBatchWithIds(generated, params.uid);
        aiIds.push(...saved.ids);
        remainingToGen -= generated.length;
      } catch (err) {
        lastAiError = err instanceof Error ? err.message : 'AI question generator request failed.';
        break;
      }
    }
  }

  // 2. Strict bank lookup: supplement ONLY with questions whose canonical subject + topic match
  // (never pull unrelated GA/subject questions unless broad fallback is explicitly requested).
  let pyqIds: string[] = [];
  const seededIds = isGaRequest ? staticGkIds : aiIds;
  if (seededIds.length < requestedCount) {
    const shortfall = requestedCount - seededIds.length;
    const allQuestions = await fetchAllQuestionsOnce();
    const existingSet = new Set(seededIds);
    const isSpecializedTier2Topic = /\b(statistics|jso|finance|accounting|audit|aao|computer|shortcut)\b/i.test(
      cleanTopic
    );
    const matchingPyqs = allQuestions
      .filter((q) => {
        if (existingSet.has(q.id)) return false;
        if (q.subject !== targetSubject) return false;
        if (!isSpecializedTier2Topic && !isCoreExamPoolQuestion(q, 'general_practice')) {
          return false;
        }
        if (isBroadSubjectRequest || allowBroadFallback) {
          return true;
        }
        return doesQuestionMatchSyllabusSelection({
          question: q,
          targetSubject,
          targetTopic: cleanTopic,
          targetChapter: catalogMatch,
        });
      })
      .sort(() => Math.random() - 0.5);
    pyqIds = matchingPyqs.slice(0, shortfall).map((q) => q.id);
  }

  const combinedIds = Array.from(new Set([...seededIds, ...pyqIds])).slice(0, requestedCount);
  if (combinedIds.length === 0) {
    throw new DomainValidationError(
      lastAiError ||
        `No verified "${cleanTopic}" questions were found in the question bank. Try switching to a broader subject test or ask Admin to import "${cleanTopic}" questions.`
    );
  }

  if (
    combinedIds.length < requestedCount &&
    !params.confirmReducedCount &&
    !allowBroadFallback &&
    !isBroadSubjectRequest
  ) {
    throw new SmartTopicShortfallError({
      topic: cleanTopic,
      subject: targetSubject,
      availableCount: combinedIds.length,
      requestedCount,
    });
  }

  const effectiveLabel =
    allowBroadFallback && combinedIds.length > seededIds.length && !isBroadSubjectRequest
      ? `${cleanTopic} + Broad ${targetSubject.toUpperCase()} Test`
      : `${cleanTopic} Smart Test`;

  const test = await createSmartPracticeTest({
    uid: params.uid,
    title: `${effectiveLabel} (${combinedIds.length} Qs)`.slice(0, 120),
    subjectScope: targetSubject,
    topicTag: allowBroadFallback && !isBroadSubjectRequest ? `${cleanTopic} (Broad)` : cleanTopic,
    questionIds: combinedIds,
    durationMinutes: safeDuration,
    scoringConfig: params.scoringConfig,
    published: false,
    assessmentType: isBroadSubjectRequest || allowBroadFallback ? 'sectional' : 'smart_topic',
  });

  return {
    test,
    pyqCount: pyqIds.length,
    aiCount: aiIds.length,
  };
}

export async function createCustomMockFromBank(params: {
  uid: string;
  filterValue: string;
  count: number;
  durationMinutes: number;
  scoringConfig: ScoringConfig;
  allowBroadFallback?: boolean;
}): Promise<MockTestDoc> {
  const allQuestions = await fetchAllQuestionsOnce();
  const selection = selectCustomMockQuestions({
    allQuestions,
    filterValue: params.filterValue,
    count: params.count,
    seedKey: `${params.uid}_${Date.now()}_${Math.random()}`,
    allowBroadFallback: params.allowBroadFallback === true,
  });
  if (selection.questionIds.length === 0) {
    throw new DomainValidationError('No matching questions found in the Question Bank for this selection.');
  }
  const safeDuration = Math.max(1, Math.min(240, Math.round(params.durationMinutes || 10)));
  return createSmartPracticeTest({
    uid: params.uid,
    title: `${selection.label} (${selection.questionIds.length} Qs)`,
    subjectScope: selection.subjectScope,
    questionIds: selection.questionIds,
    durationMinutes: safeDuration,
    scoringConfig: params.scoringConfig,
    published: false,
    assessmentType: 'custom_practice',
  });
}

export async function createWrongTopicsRevisionTest(params: {
  uid: string;
  topicNames: string[];
  wrongQuestionIds: string[];
  targetCount?: number;
  scoringConfig: ScoringConfig;
}): Promise<MockTestDoc> {
  const allQuestions = await fetchAllQuestionsOnce();
  const limit = Math.max(5, Math.min(50, params.targetCount ?? 15));
  const normTopics = new Set(params.topicNames.map((t) => t.trim().toLowerCase()).filter(Boolean));
  const byId = new Map(allQuestions.map((q) => [q.id, q]));

  const chosen: string[] = [];
  const chosenSet = new Set<string>();

  for (const qid of params.wrongQuestionIds) {
    if (chosen.length >= limit) break;
    if (byId.has(qid) && !chosenSet.has(qid)) {
      chosen.push(qid);
      chosenSet.add(qid);
    }
  }

  const matchingTopicPool = allQuestions
    .filter((q) => normTopics.has(q.topic.trim().toLowerCase()) && !chosenSet.has(q.id))
    .sort(() => Math.random() - 0.5);

  for (const q of matchingTopicPool) {
    if (chosen.length >= limit) break;
    chosen.push(q.id);
    chosenSet.add(q.id);
  }

  if (chosen.length === 0) {
    throw new DomainValidationError('No revision questions available for these weak topics right now.');
  }

  const chosenSubs = new Set(chosen.map((id) => byId.get(id)?.subject).filter(Boolean));
  const subjectScope: 'full' | SubjectKey =
    chosenSubs.size === 1 ? (Array.from(chosenSubs)[0] as SubjectKey) : 'full';
  const topicPreview = params.topicNames.slice(0, 2).join(', ');
  const titleSuffix = params.topicNames.length > 2 ? ` +${params.topicNames.length - 2} more` : '';
  const title = topicPreview
    ? `Weak Topic Revision: ${topicPreview}${titleSuffix}`
    : `Weak Topics Revision (${chosen.length} Qs)`;

  return createSmartPracticeTest({
    uid: params.uid,
    title: title.slice(0, 120),
    subjectScope,
    questionIds: chosen,
    durationMinutes: Math.max(5, Math.min(45, chosen.length)),
    scoringConfig: params.scoringConfig,
    published: false,
    assessmentType: 'revision_test',
  });
}

const dailyAutoGenerationLocks = new Map<string, Promise<boolean>>();

export async function ensureDailyAutoMock(params: {
  scoringConfig: ScoringConfig;
  revisionItems?: RevisionItemDoc[];
  recentQuestionIds?: string[];
  forceDateKey?: string;
  examTier?: ExamTier;
}): Promise<boolean> {
  const examTier: ExamTier = params.examTier ?? 'tier1';
  const dateKey = params.forceDateKey || getIstUnderscoreDateKey();
  const dailyTestId =
    examTier === 'tier2'
      ? `${DAILY_MOCK_PREFIX}t2_${dateKey}`
      : `${DAILY_MOCK_PREFIX}${dateKey}`;

  const existingLocal = readLocalDb().tests[dailyTestId];
  if (existingLocal || readLocalDb().deletedIds.tests.includes(dailyTestId)) {
    return false;
  }

  const existingLock = dailyAutoGenerationLocks.get(dailyTestId);
  if (existingLock) return existingLock;

  const task = (async () => {
    try {
      if (!isFirestoreQuotaExceeded()) {
        try {
          const existingSnap = await getDoc(doc(db, 'tests', dailyTestId));
          if (existingSnap.exists()) {
            return false;
          }
        } catch (err) {
          if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
        }
      }

      // Bank-FIRST policy: combine Firestore + local + static tier-strict banks before spending any AI tokens
      const [firestoreBank, staticTierBank] = await Promise.all([
        fetchAllQuestionsOnce(),
        loadStaticQuestionsForTier(examTier),
      ]);
      const combinedMap = new Map<string, QuestionDoc>();
      for (const q of [...staticTierBank, ...firestoreBank]) {
        if (examTier === 'tier1' && q.examTier === 'tier2') continue;
        combinedMap.set(q.id, q);
      }
      const bankQuestions = Array.from(combinedMap.values());
      const targetDailyCount = 20;

      const bankSelection =
        bankQuestions.length > 0
          ? buildAdaptiveQuestionSelection({
              allQuestions: bankQuestions,
              revisionItems: params.revisionItems ?? [],
              recentQuestionIds: params.recentQuestionIds ?? [],
              subjectScope: 'full',
              count: targetDailyCount,
              includeRevisionVault: true,
              includeMasteredVault: false,
              seedKey: dailyTestId,
            }).questionIds
          : [];

      // Only call AI if the bank has fewer questions than needed
      let freshAiIds: string[] = [];
      const shortfall = Math.max(0, targetDailyCount - bankSelection.length);
      if (shortfall > 0) {
        try {
          const recentTopics = Array.from(new Set(bankQuestions.slice(0, 12).map((q) => q.topic)));
          const data = await aiGenerateDailyPack({
            dateKey,
            avoidTopics: recentTopics,
            perSubject: Math.max(1, Math.ceil(shortfall / 4)),
            timeoutMs: 12_000,
          });
          if (Array.isArray(data.questions) && data.questions.length > 0) {
            const tagged = data.questions.map((q) => ({ ...q, examTier }));
            const saved = await addQuestionsBatchWithIds(tagged, 'auto_daily_engine');
            freshAiIds = saved.ids;
          }
        } catch {
          // Bank questions remain authoritative
        }
      }

      const finalIds = Array.from(new Set([...bankSelection, ...freshAiIds])).slice(0, 100);
      if (finalIds.length === 0) {
        return false;
      }

      const tierPrefix = examTier === 'tier2' ? '[Tier-II] ' : '[Tier-I] ';
      await createSmartPracticeTest({
        fixedId: dailyTestId,
        uid: 'auto_daily_engine',
        title: `${tierPrefix}${formatDailyMockTitle(dateKey)}`.slice(0, 120),
        subjectScope: 'full',
        questionIds: finalIds,
        durationMinutes: Math.max(15, Math.min(60, finalIds.length)),
        scoringConfig: params.scoringConfig,
        published: true,
        examTier,
        expiresAtMs: getIstDayEndMs(),
        assessmentType:
          finalIds.length >= 90
            ? examTier === 'tier2'
              ? 'tier2_full_mock'
              : 'tier1_full_mock'
            : 'custom_practice',
      });

      return true;
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return false;
    } finally {
      dailyAutoGenerationLocks.delete(dailyTestId);
    }
  })();

  dailyAutoGenerationLocks.set(dailyTestId, task);
  return task;
}

export interface SavedAttemptResponseDoc {
  questionId: string;
  selectedIndex: number;
  isCorrect: boolean;
  timeSpentSec: number;
  markedForReview: boolean;
}

export async function fetchAttemptResponses(
  uid: string,
  attemptId: string
): Promise<Record<string, SavedAttemptResponseDoc>> {
  const localMap = readLocalDb().attemptResponses[attemptId];
  if (localMap && Object.keys(localMap).length > 0) {
    return localMap;
  }
  if (isFirestoreQuotaExceeded()) {
    return localMap ?? {};
  }
  try {
    const snap = await getDocs(
      query(collection(db, 'attempts', attemptId, 'responses'), where('uid', '==', uid))
    );
    const map: Record<string, SavedAttemptResponseDoc> = {};
    for (const d of snap.docs) {
      const data = d.data() as SavedAttemptResponseDoc;
      map[d.id] = {
        questionId: data.questionId || d.id,
        selectedIndex: typeof data.selectedIndex === 'number' ? data.selectedIndex : -1,
        isCorrect: Boolean(data.isCorrect),
        timeSpentSec: typeof data.timeSpentSec === 'number' ? data.timeSpentSec : 0,
        markedForReview: Boolean(data.markedForReview),
      };
    }
    if (Object.keys(map).length > 0) {
      mutateLocalDb((draft) => {
        draft.attemptResponses[attemptId] = map;
      });
    }
    return map;
  } catch (err) {
    if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    return localMap ?? {};
  }
}

export async function ensureDailySectionalAutoMocks(params: {
  scoringConfig: ScoringConfig;
  revisionItems?: RevisionItemDoc[];
  recentQuestionIds?: string[];
  forceDateKey?: string;
  subjects?: SubjectKey[];
  examTier?: ExamTier;
}): Promise<number> {
  const examTier: ExamTier = params.examTier ?? 'tier1';
  const dateKey = params.forceDateKey || getIstUnderscoreDateKey();
  const subjects: SubjectKey[] = params.subjects ?? ['quant', 'reasoning', 'english', 'ga'];
  const lockKey = `sec_suite_${examTier}_${dateKey}`;

  if (dailyAutoGenerationLocks.has(lockKey)) {
    const ok = await dailyAutoGenerationLocks.get(lockKey);
    return ok ? 1 : 0;
  }

  let createdCount = 0;
  const runner = (async () => {
    try {
      let bankQuestions: QuestionDoc[] | null = null;
      const getBank = async () => {
        if (!bankQuestions) {
          const [firestoreBank, staticBank] = await Promise.all([
            fetchAllQuestionsOnce(),
            loadStaticQuestionsForTier(examTier),
          ]);
          const combined = new Map<string, QuestionDoc>();
          for (const q of [...staticBank, ...firestoreBank]) {
            if (examTier === 'tier1' && q.examTier === 'tier2') continue;
            combined.set(q.id, q);
          }
          bankQuestions = Array.from(combined.values());
        }
        return bankQuestions;
      };

      for (const subject of subjects) {
        const baseSecId = buildDailySectionalTestId(subject, dateKey);
        const secTestId = examTier === 'tier2' ? `${baseSecId}_t2` : baseSecId;
        const localDb = readLocalDb();
        if (localDb.tests[secTestId] || localDb.deletedIds.tests.includes(secTestId)) {
          continue;
        }
        if (!isFirestoreQuotaExceeded()) {
          try {
            const existing = await getDoc(doc(db, 'tests', secTestId));
            if (existing.exists()) continue;
          } catch (err) {
            if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
          }
        }

        const allBank = await getBank();
        const targetQs = 15;
        const selection =
          allBank.length > 0
            ? buildAdaptiveQuestionSelection({
                allQuestions: allBank,
                revisionItems: params.revisionItems ?? [],
                recentQuestionIds: params.recentQuestionIds ?? [],
                subjectScope: subject,
                count: targetQs,
                includeRevisionVault: true,
                includeMasteredVault: false,
                seedKey: secTestId,
              }).questionIds
            : [];

        // Bank-FIRST: only call AI when the combined Question Bank cannot supply targetQs
        let freshIds: string[] = [];
        const shortfall = Math.max(0, targetQs - selection.length);
        if (shortfall > 0 && subject !== 'ga') {
          try {
            const data = await aiGenerateQuestions({
              subject,
              topic: 'SSC CGL Daily Sectional Sprint',
              difficulty: 'medium',
              count: Math.min(10, shortfall),
              timeoutMs: 12_000,
            });
            if (Array.isArray(data.questions) && data.questions.length > 0) {
              const tagged = data.questions.map((q) => ({ ...q, examTier }));
              const saved = await addQuestionsBatchWithIds(tagged, 'auto_daily_engine');
              freshIds = saved.ids;
            }
          } catch {
            // Fall back smoothly to existing bank
          }
        }

        const finalIds = Array.from(new Set([...selection, ...freshIds])).slice(0, targetQs);
        if (finalIds.length === 0) continue;

        const tierPrefix = examTier === 'tier2' ? '[Tier-II] ' : '[Tier-I] ';
        await createSmartPracticeTest({
          fixedId: secTestId,
          uid: 'auto_daily_engine',
          title: `${tierPrefix}${formatDailySectionalTitle(subject, dateKey)}`.slice(0, 120),
          subjectScope: subject,
          questionIds: finalIds,
          durationMinutes: Math.max(10, Math.min(30, finalIds.length)),
          scoringConfig: params.scoringConfig,
          published: true,
          examTier,
          expiresAtMs: getIstDayEndMs(),
          assessmentType: 'sectional',
        });
        createdCount += 1;
      }

      return createdCount > 0;
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return false;
    } finally {
      dailyAutoGenerationLocks.delete(lockKey);
    }
  })();

  dailyAutoGenerationLocks.set(lockKey, runner);
  await runner;
  return createdCount;
}

export async function ensureDailyCohortTask(params?: {
  forceDateKey?: string;
}): Promise<boolean> {
  const dateKey = params?.forceDateKey || getIstUnderscoreDateKey();
  const taskId = `daily_task_${dateKey}`;
  const dueDate = dateKey.replace(/_/g, '-');

  const localDb = readLocalDb();
  if (localDb.tasks[taskId] || localDb.deletedIds.tasks.includes(taskId)) {
    return false;
  }

  const existingLock = dailyAutoGenerationLocks.get(taskId);
  if (existingLock) return existingLock;

  const taskRunner = (async () => {
    try {
      if (!isFirestoreQuotaExceeded()) {
        try {
          const snap = await getDoc(doc(db, 'tasks', taskId));
          if (snap.exists()) return false;
        } catch (err) {
          if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
        }
      }

      const parts = dateKey.split('_').map(Number);
      const label =
        parts.length === 3 && parts.every((n) => Number.isFinite(n))
          ? new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
            })
          : dueDate;

      const nowMs = Date.now();
      const localTask: CohortTaskDoc = {
        id: taskId,
        title: `Daily Consistency Sprint — ${label}`.slice(0, 120),
        description:
          'Complete at least 1 fresh mock or sectional sprint (≥60% correct answers) today to claim Bonus XP before IST midnight.',
        targetTests: 1,
        targetSubject: 'all',
        bonusXp: 40,
        dueDate,
        active: true,
        createdAt: nowMs,
        updatedAt: nowMs,
      };

      const applyLocal = () => {
        mutateLocalDb((draft) => {
          draft.tasks[taskId] = localTask;
        });
        return true;
      };

      return executeWriteWithLocalFallback({
        tryRemote: async () => {
          await setDoc(doc(db, 'tasks', taskId), {
            title: localTask.title,
            description: localTask.description,
            targetTests: localTask.targetTests,
            targetSubject: localTask.targetSubject,
            bonusXp: localTask.bonusXp,
            dueDate: localTask.dueDate,
            active: localTask.active,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return applyLocal();
        },
        applyLocal,
        op: { entity: 'task', docId: taskId },
      });
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return false;
    } finally {
      dailyAutoGenerationLocks.delete(taskId);
    }
  })();

  dailyAutoGenerationLocks.set(taskId, taskRunner);
  return taskRunner;
}

export async function ensureDailyAutomationSuite(params: {
  scoringConfig: ScoringConfig;
  revisionItems?: RevisionItemDoc[];
  recentQuestionIds?: string[];
  forceDateKey?: string;
  examTier?: ExamTier;
}): Promise<{ dailyMockCreated: boolean; sectionalsCreated: number; dailyTaskCreated: boolean }> {
  const examTier: ExamTier = params.examTier ?? 'tier1';
  const dateKey = params.forceDateKey || getIstUnderscoreDateKey();
  const dailyDoneKey = `getcgl_daily_suite_done_${examTier}_${dateKey}`;
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem(dailyDoneKey) === '1') {
      return { dailyMockCreated: false, sectionalsCreated: 0, dailyTaskCreated: false };
    }
  } catch {
    // Ignore storage read errors
  }

  const dailyMockCreated = await ensureDailyAutoMock({ ...params, examTier });
  const sectionalsCreated = await ensureDailySectionalAutoMocks({ ...params, examTier });
  const dailyTaskCreated = await ensureDailyCohortTask({ forceDateKey: dateKey });

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(dailyDoneKey, '1');
    }
  } catch {
    // Ignore storage write errors
  }

  return { dailyMockCreated, sectionalsCreated, dailyTaskCreated };
}

// --- Zero-Loss Exam Draft Persistence (Firestore + Local Storage Fallback) ---

function localDraftStorageKey(uid: string, testId: string): string {
  return `getcgl_exam_draft_${uid}_${testId}`;
}

function legacyDraftStorageKey(uid: string, testId: string): string {
  return `sankalp_exam_draft_${uid}_${testId}`;
}

function readAllLocalDrafts(uid: string): TestDraftDoc[] {
  const drafts: TestDraftDoc[] = [];
  const prefixNew = `getcgl_exam_draft_${uid}_`;
  const prefixOld = `sankalp_exam_draft_${uid}_`;
  const seen = new Set<string>();
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (!k.startsWith(prefixNew) && !k.startsWith(prefixOld)) continue;
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<TestDraftDoc> & { testId?: string };
      const testId = k.startsWith(prefixNew) ? k.slice(prefixNew.length) : k.slice(prefixOld.length);
      if (!testId || seen.has(testId)) continue;
      seen.add(testId);
      const responses = parsed.responses ?? {};
      const answeredCount =
        typeof parsed.answeredCount === 'number'
          ? parsed.answeredCount
          : Object.values(responses).filter((r) => r && r.selectedIndex >= 0 && r.selectedIndex <= 3).length;
      drafts.push({
        id: testId,
        uid,
        testId,
        testTitle: parsed.testTitle || testId,
        subjectScope: parsed.subjectScope || 'full',
        currentIdx: Math.max(0, Number(parsed.currentIdx ?? 0)),
        secondsLeft: Math.max(0, Number(parsed.secondsLeft ?? 0)),
        lang: parsed.lang === 'hi' ? 'hi' : 'en',
        answeredCount,
        totalQuestions: Math.max(1, Number(parsed.totalQuestions ?? Object.keys(responses).length ?? 1)),
        responses,
        ...(parsed.sectionSecondsLeft ? { sectionSecondsLeft: parsed.sectionSecondsLeft } : {}),
        ...(typeof parsed.activeSectionIdx === 'number' ? { activeSectionIdx: parsed.activeSectionIdx } : {}),
        ...(typeof parsed.examSessionId === 'string' && parsed.examSessionId
          ? { examSessionId: parsed.examSessionId }
          : {}),
        ...(typeof parsed.deadlineAtMs === 'number' && Number.isFinite(parsed.deadlineAtMs)
          ? { deadlineAtMs: parsed.deadlineAtMs }
          : {}),
        ...(typeof parsed.sectionDeadlineAtMs === 'number' && Number.isFinite(parsed.sectionDeadlineAtMs)
          ? { sectionDeadlineAtMs: parsed.sectionDeadlineAtMs }
          : {}),
        updatedAtMs: Number(parsed.updatedAtMs ?? Date.now()),
      });
    }
  } catch {
    // Ignore storage read issues
  }
  return drafts.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
}

export async function saveTestDraft(params: {
  uid: string;
  testId: string;
  testTitle: string;
  subjectScope: string;
  currentIdx: number;
  secondsLeft: number;
  lang: LanguageMode;
  totalQuestions: number;
  responses: Record<string, QuestionResponseState>;
  sectionSecondsLeft?: Partial<Record<SubjectKey, number>>;
  activeSectionIdx?: number;
  examSessionId?: string;
  deadlineAtMs?: number;
  sectionDeadlineAtMs?: number;
}): Promise<void> {
  const safeResponses: Record<string, QuestionResponseState> = {};
  let answeredCount = 0;
  let count = 0;
  for (const [qId, st] of Object.entries(params.responses)) {
    if (count >= 120) break;
    if (!st) continue;
    const sel = Number.isFinite(st.selectedIndex) ? st.selectedIndex : -1;
    if (sel >= 0 && sel <= 3) answeredCount += 1;
    safeResponses[qId] = {
      questionId: qId,
      visited: Boolean(st.visited),
      selectedIndex: sel,
      markedForReview: Boolean(st.markedForReview),
      timeSpentSec: Math.max(0, Math.round(st.timeSpentSec || 0)),
    };
    count += 1;
  }

  const nowMs = Date.now();
  // Remote Firestore testDrafts schema enforces strict hasOnly keys; keep wall-clock deadlines local-only.
  const remoteDraftDoc: TestDraftDoc = {
    id: params.testId,
    uid: params.uid,
    testId: params.testId,
    testTitle: params.testTitle.slice(0, 120) || 'Mock Test',
    subjectScope: params.subjectScope.slice(0, 40) || 'full',
    currentIdx: Math.max(0, Math.min(200, Math.round(params.currentIdx))),
    secondsLeft: Math.max(0, Math.min(20000, Math.round(params.secondsLeft))),
    lang: params.lang === 'hi' ? 'hi' : 'en',
    answeredCount,
    totalQuestions: Math.max(1, Math.min(200, Math.round(params.totalQuestions))),
    responses: safeResponses,
    ...(params.sectionSecondsLeft ? { sectionSecondsLeft: params.sectionSecondsLeft } : {}),
    ...(typeof params.activeSectionIdx === 'number'
      ? { activeSectionIdx: Math.max(0, Math.min(3, Math.round(params.activeSectionIdx))) }
      : {}),
    updatedAtMs: nowMs,
  };

  const localDraftDoc: TestDraftDoc = {
    ...remoteDraftDoc,
    ...(params.examSessionId ? { examSessionId: params.examSessionId } : {}),
    ...(typeof params.deadlineAtMs === 'number' && Number.isFinite(params.deadlineAtMs)
      ? { deadlineAtMs: params.deadlineAtMs }
      : {}),
    ...(typeof params.sectionDeadlineAtMs === 'number' && Number.isFinite(params.sectionDeadlineAtMs)
      ? { sectionDeadlineAtMs: params.sectionDeadlineAtMs }
      : {}),
  };

  try {
    localStorage.setItem(
      localDraftStorageKey(params.uid, params.testId),
      JSON.stringify(localDraftDoc)
    );
    // Physically remove legacy sankalp_exam_draft_* copy when saving the canonical key
    localStorage.removeItem(legacyDraftStorageKey(params.uid, params.testId));
  } catch {
    // Ignore storage quota errors
  }

  void saveOfflineExamDraft(localDraftDoc);

  if (isFirestoreQuotaExceeded()) {
    return;
  }

  try {
    await raceWithWriteTimeout(
      setDoc(doc(db, 'students', params.uid, 'testDrafts', params.testId), {
        ...remoteDraftDoc,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    if (isQuotaExceededError(err)) {
      markFirestoreQuotaExceeded(err);
    }
    // Local cache already written for instant resume; silently tolerate offline/quota/pending rules
  }
}

export async function fetchTestDraft(uid: string, testId: string): Promise<TestDraftDoc | null> {
  let localDraft: TestDraftDoc | null = null;
  try {
    const raw =
      localStorage.getItem(localDraftStorageKey(uid, testId)) ??
      localStorage.getItem(legacyDraftStorageKey(uid, testId));
    if (raw) {
      const parsed = JSON.parse(raw) as TestDraftDoc;
      if (parsed && parsed.responses) {
        localDraft = parsed;
      }
    }
  } catch {
    // Ignore
  }

  try {
    const idbDraft = await getOfflineExamDraft(uid, testId);
    if (idbDraft && (!localDraft || (idbDraft.updatedAtMs || 0) > (localDraft.updatedAtMs || 0))) {
      localDraft = idbDraft;
    }
  } catch {
    // Ignore IDB fallback errors
  }

  const canFetchRemote =
    !isFirestoreQuotaExceeded() &&
    (typeof navigator === 'undefined' || navigator.onLine !== false);
  if (!canFetchRemote) {
    return localDraft;
  }

  try {
    const remote = await Promise.race([
      getDoc(doc(db, 'students', uid, 'testDrafts', testId)),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
    ]);
    if (remote && remote.exists()) {
      const remoteData = { id: remote.id, ...(remote.data() as Omit<TestDraftDoc, 'id'>) };
      if (!localDraft || (remoteData.updatedAtMs || 0) >= (localDraft.updatedAtMs || 0)) {
        return remoteData;
      }
    }
  } catch {
    // Fall back to local draft cleanly
  }
  return localDraft;
}

export function subscribeTestDrafts(
  uid: string,
  onChange: (drafts: TestDraftDoc[]) => void
): Unsubscribe {
  let latestRemote: TestDraftDoc[] = [];

  const emit = () => {
    const byId = new Map<string, TestDraftDoc>();
    for (const l of readAllLocalDrafts(uid)) {
      byId.set(l.testId, l);
    }
    for (const remote of latestRemote) {
      const prev = byId.get(remote.testId);
      if (!prev || (remote.updatedAtMs || 0) >= (prev.updatedAtMs || 0)) {
        byId.set(remote.testId, remote);
      }
    }
    const merged = Array.from(byId.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = query(collection(db, 'students', uid, 'testDrafts'), where('uid', '==', uid));
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<TestDraftDoc, 'id'>),
      }));
      emit();
    },
    () => {
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export async function deleteTestDraft(uid: string, testId: string): Promise<void> {
  try {
    localStorage.removeItem(localDraftStorageKey(uid, testId));
    localStorage.removeItem(legacyDraftStorageKey(uid, testId));
  } catch {
    // Ignore
  }
  void deleteOfflineExamDraft(uid, testId);
  if (isFirestoreQuotaExceeded()) return;
  try {
    await raceWithWriteTimeout(deleteDoc(doc(db, 'students', uid, 'testDrafts', testId)));
  } catch (err) {
    if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    // Ignore if offline or rule missing
  }
}

// --- Indestructible Progress Backup (DB + Server Disk Snapshot, Deletion Prohibited) ---

function extractAnyMs(raw: unknown): number {
  if (!raw) return 0;
  if (typeof (raw as { toMillis?: () => number }).toMillis === 'function') {
    return (raw as { toMillis: () => number }).toMillis();
  }
  if (raw instanceof Date) return raw.getTime();
  if (typeof raw === 'string' || typeof raw === 'number') {
    const t = new Date(raw).getTime();
    return Number.isNaN(t) ? 0 : t;
  }
  return 0;
}

export async function saveProgressBackup(params: {
  student: StudentProfile;
  leaderboardEntry: LeaderboardEntry | null | undefined;
  attempts: TestAttemptDoc[];
  totalStudySec: number;
}): Promise<ProgressBackupDoc> {
  const { student, leaderboardEntry, attempts, totalStudySec } = params;
  const studentAttempts = attempts.filter((a) => a.uid === student.uid);
  const completedCount = studentAttempts.filter(isAttemptComplete).length;
  const nowMs = Date.now();
  const backupId = `backup_${student.uid}`.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);

  const attemptsHistory: ProgressBackupAttemptSummary[] = studentAttempts.slice(0, 100).map((a) => ({
    attemptId: a.id,
    testId: a.testId,
    testTitle: a.testTitle.slice(0, 120),
    subjectScope: a.subjectScope.slice(0, 40),
    score: Number(a.score || 0),
    maxScore: Number(a.maxScore || 0),
    accuracy: Number(a.accuracy || 0),
    correctCount: Math.max(0, Math.round(a.correctCount || 0)),
    wrongCount: Math.max(0, Math.round(a.wrongCount || 0)),
    skippedCount: Math.max(0, Math.round(a.skippedCount || 0)),
    xpEarned: Number(a.xpEarned || 0),
    totalTimeSec: Math.max(0, Math.round(a.totalTimeSec || 0)),
    isComplete: isAttemptComplete(a),
    recordedAtMs: extractAnyMs(a.createdAt) || nowMs,
  }));

  const payload: ProgressBackupDoc = {
    id: backupId,
    uid: student.uid,
    loginId: (student.loginId || student.uid).slice(0, 120),
    displayName: (student.displayName || 'Aspirant').slice(0, 80),
    targetPost: (student.targetPost || 'SSC CGL').slice(0, 80),
    slotNumber: Math.min(5, Math.max(1, Math.round(student.slotNumber || 1))),
    totalXp: Number(leaderboardEntry?.totalXp ?? 0),
    testsCompleted: Math.max(completedCount, leaderboardEntry?.testsAttempted ?? 0),
    totalSubmissions: studentAttempts.length,
    bestScore: Number(leaderboardEntry?.bestScore ?? 0),
    avgAccuracy: Number(leaderboardEntry?.avgAccuracy ?? 0),
    totalStudySec: Math.max(0, Math.round(totalStudySec || 0)),
    attemptsHistory,
    updatedAtMs: nowMs,
  };

  try {
    localStorage.setItem(`getcgl_progress_backup_${student.uid}`, JSON.stringify(payload));
  } catch {
    // Ignore local storage quota
  }

  // Persist permanent Firestore backup (non-deletable) unless quota circuit-breaker is tripped
  if (!isFirestoreQuotaExceeded()) {
    void setDoc(doc(db, 'progressBackups', backupId), {
      uid: payload.uid,
      loginId: payload.loginId,
      displayName: payload.displayName,
      targetPost: payload.targetPost,
      slotNumber: payload.slotNumber,
      totalXp: payload.totalXp,
      testsCompleted: payload.testsCompleted,
      totalSubmissions: payload.totalSubmissions,
      bestScore: payload.bestScore,
      avgAccuracy: payload.avgAccuracy,
      totalStudySec: payload.totalStudySec,
      attemptsHistory: payload.attemptsHistory,
      updatedAtMs: payload.updatedAtMs,
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      if (isQuotaExceededError(err)) {
        markFirestoreQuotaExceeded(err);
      }
    });
  }

  return payload;
}

// --- Admin Support Tickets & Resolution Notifications ---

export async function createSupportTicket(params: {
  uid: string;
  loginId: string;
  studentName: string;
  targetPost: string;
  subject: string;
  message: string;
}): Promise<string> {
  const cleanMessage = params.message.trim().slice(0, 2000);
  if (!cleanMessage) {
    throw new DomainValidationError('Please describe the issue before submitting.');
  }
  const cleanSubject = (params.subject.trim() || 'Platform Issue / Bug Report').slice(0, 120);
  const ticketId = makeId(`tkt_${params.uid}`).slice(0, 128);
  const nowMs = Date.now();
  const baseTicket: SupportTicketDoc = {
    id: ticketId,
    uid: params.uid,
    loginId: (params.loginId || params.uid).slice(0, 120),
    studentName: (params.studentName || 'Aspirant').slice(0, 80),
    targetPost: (params.targetPost || 'SSC CGL').slice(0, 80),
    subject: cleanSubject,
    message: cleanMessage,
    status: 'open',
    resolutionNotified: false,
    resolutionAcked: false,
    createdAtMs: nowMs,
    resolvedAtMs: 0,
    updatedAt: nowMs,
  };

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      draft.supportTickets[ticketId] = baseTicket;
    });
    return ticketId;
  };

  return executeWriteWithLocalFallback({
    tryRemote: async () => {
      await setDoc(doc(db, 'supportTickets', ticketId), {
        uid: baseTicket.uid,
        loginId: baseTicket.loginId,
        studentName: baseTicket.studentName,
        targetPost: baseTicket.targetPost,
        subject: baseTicket.subject,
        message: baseTicket.message,
        status: baseTicket.status,
        resolutionNotified: baseTicket.resolutionNotified,
        resolutionAcked: baseTicket.resolutionAcked,
        createdAtMs: baseTicket.createdAtMs,
        resolvedAtMs: baseTicket.resolvedAtMs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return applyLocal();
    },
    applyLocal,
    op: { entity: 'supportTicket', docId: ticketId },
  });
}

export function subscribeSupportTickets(
  uid: string | null,
  onChange: (tickets: SupportTicketDoc[]) => void
): Unsubscribe {
  const path = 'supportTickets';
  let latestRemote: SupportTicketDoc[] = [];

  const emit = () => {
    const localDb = readLocalDb();
    const localTickets = Object.values(localDb.supportTickets).filter((t) =>
      uid ? t.uid === uid : true
    );
    const merged = mergeByIdWithTombstones({
      remoteItems: latestRemote,
      localItems: localTickets,
      getId: (t) => t.id,
    }).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = uid
    ? query(collection(db, 'supportTickets'), where('uid', '==', uid))
    : query(collection(db, 'supportTickets'), where('status', 'in', ['open', 'resolved']));

  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SupportTicketDoc, 'id'>),
      }));
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, path);
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export async function resolveSupportTicket(
  ticketId: string,
  adminReply?: string
): Promise<void> {
  const cleanReply = (adminReply ?? '').trim().slice(0, 1000);
  const nowMs = Date.now();

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      const existing = draft.supportTickets[ticketId];
      if (existing) {
        draft.supportTickets[ticketId] = {
          ...existing,
          status: 'resolved',
          resolutionNotified: true,
          resolutionAcked: false,
          resolvedAtMs: nowMs,
          ...(cleanReply ? { adminReply: cleanReply } : {}),
          updatedAt: nowMs,
        };
      }
    });
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      const patch: Record<string, unknown> = {
        status: 'resolved',
        resolutionNotified: true,
        resolutionAcked: false,
        resolvedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      };
      if (cleanReply) patch.adminReply = cleanReply;
      await updateDoc(doc(db, 'supportTickets', ticketId), patch);
      applyLocal();
    },
    applyLocal,
    op: { entity: 'supportTicket', docId: ticketId },
  });
}

export async function acknowledgeResolvedTicket(ticketId: string): Promise<void> {
  const nowMs = Date.now();
  const applyLocal = () => {
    mutateLocalDb((draft) => {
      const existing = draft.supportTickets[ticketId];
      if (existing) {
        draft.supportTickets[ticketId] = {
          ...existing,
          resolutionAcked: true,
          updatedAt: nowMs,
        };
      }
    });
  };

  try {
    await executeWriteWithLocalFallback({
      tryRemote: async () => {
        await updateDoc(doc(db, 'supportTickets', ticketId), {
          resolutionAcked: true,
          updatedAt: serverTimestamp(),
        });
        applyLocal();
      },
      applyLocal,
      op: { entity: 'supportTicket', docId: ticketId },
    });
  } catch {
    applyLocal();
  }
}

// --- Pending Cloud Sync Engine ---

let syncInProgress = false;
let lastCloudSyncAtMs: number | null = null;
let lastSyncErrorMessage: string | null = null;
const syncHealthListeners = new Set<() => void>();
const autoAttemptedPermanentSyncKeys = new Set<string>();

function sanitizeFirestoreRuleId(raw: unknown, fallback: string): string {
  const cleaned = typeof raw === 'string' ? raw.trim().replace(/[^a-zA-Z0-9_\-]/g, '_') : '';
  if (cleaned.length >= 1) return cleaned.slice(0, 128);
  return fallback;
}

function notifySyncHealthListeners(): void {
  for (const listener of syncHealthListeners) {
    try {
      listener();
    } catch {
      // Ignore subscriber errors
    }
  }
}

export function getSyncHealthState(): SyncHealthState {
  const dbState = readLocalDb();
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  return computeSyncHealthState({
    isOnline,
    isSyncing: syncInProgress,
    quotaExceeded: isFirestoreQuotaExceeded(),
    pendingCount: dbState.pendingSyncOps.length,
    failedOps: dbState.failedSyncOps ?? [],
    lastSyncAtMs: lastCloudSyncAtMs,
    lastError: lastSyncErrorMessage,
  });
}

export function subscribeSyncHealthState(onChange: (state: SyncHealthState) => void): () => void {
  const emit = () => onChange(getSyncHealthState());
  emit();
  syncHealthListeners.add(emit);
  const unsubDb = subscribeLocalDb(emit);
  if (typeof window !== 'undefined') {
    window.addEventListener('online', emit);
    window.addEventListener('offline', emit);
  }
  return () => {
    syncHealthListeners.delete(emit);
    unsubDb();
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', emit);
      window.removeEventListener('offline', emit);
    }
  };
}

export function getFailedSyncOps(): FailedSyncOp[] {
  return [...(readLocalDb().failedSyncOps ?? [])];
}

export function getNextPendingSyncDelayMs(): number | null {
  return getNextSyncRetryDelayMs(readLocalDb().pendingSyncOps);
}

export async function retryFailedSyncOps(targetKey?: string): Promise<{
  requeued: number;
  synced: number;
  remaining: number;
  failedCount: number;
  quotaBlocked: boolean;
}> {
  let requeued = 0;
  mutateLocalDb((draft) => {
    const res = requeueFailedOpsForRetry(
      draft.failedSyncOps ?? [],
      draft.pendingSyncOps,
      targetKey
    );
    draft.pendingSyncOps = res.nextPendingOps;
    draft.failedSyncOps = res.nextFailedOps;
    requeued = res.requeuedCount;
  });
  if (targetKey) {
    autoAttemptedPermanentSyncKeys.delete(targetKey);
  } else {
    autoAttemptedPermanentSyncKeys.clear();
  }
  lastSyncErrorMessage = null;
  notifySyncHealthListeners();
  const syncRes = await syncPendingLocalOpsToCloud({ force: true });
  return {
    requeued,
    ...syncRes,
    failedCount: (readLocalDb().failedSyncOps ?? []).length,
  };
}

export async function autoRecoverAndSyncCloudOps(options?: {
  forceTransient?: boolean;
  includePermanentOnce?: boolean;
}): Promise<{
  requeued: number;
  synced: number;
  remaining: number;
  failedCount: number;
  quotaBlocked: boolean;
}> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const cur = readLocalDb();
    return {
      requeued: 0,
      synced: 0,
      remaining: cur.pendingSyncOps.length,
      failedCount: (cur.failedSyncOps ?? []).length,
      quotaBlocked: isFirestoreQuotaExceeded(),
    };
  }
  if (isFirestoreQuotaExceeded() && !options?.forceTransient) {
    const cur = readLocalDb();
    return {
      requeued: 0,
      synced: 0,
      remaining: cur.pendingSyncOps.length,
      failedCount: (cur.failedSyncOps ?? []).length,
      quotaBlocked: true,
    };
  }

  const nowMs = Date.now();
  const snapshot = readLocalDb();
  const recoverable = selectAutoRecoverableFailedOps(snapshot.failedSyncOps ?? [], {
    nowMs,
    forceTransient: options?.forceTransient,
    includePermanentOnce: options?.includePermanentOnce,
    attemptedPermanentKeys: autoAttemptedPermanentSyncKeys,
  });

  let requeued = 0;
  if (recoverable.length > 0) {
    const recoverableKeys = new Set(recoverable.map((op) => op.key));
    for (const op of recoverable) {
      if (op.permanent) {
        autoAttemptedPermanentSyncKeys.add(op.key);
      }
    }
    mutateLocalDb((draft) => {
      let pending = draft.pendingSyncOps;
      let failed = draft.failedSyncOps ?? [];
      for (const key of recoverableKeys) {
        const res = requeueFailedOpsForRetry(failed, pending, key, nowMs);
        pending = res.nextPendingOps;
        failed = res.nextFailedOps;
        requeued += res.requeuedCount;
      }
      draft.pendingSyncOps = pending;
      draft.failedSyncOps = failed;
    });
    lastSyncErrorMessage = null;
    notifySyncHealthListeners();
  }

  const latest = readLocalDb();
  if (latest.pendingSyncOps.length === 0) {
    return {
      requeued,
      synced: 0,
      remaining: 0,
      failedCount: (latest.failedSyncOps ?? []).length,
      quotaBlocked: isFirestoreQuotaExceeded(),
    };
  }

  const syncRes = await syncPendingLocalOpsToCloud({
    force: Boolean(options?.forceTransient || requeued > 0),
  });
  return {
    requeued,
    ...syncRes,
    failedCount: (readLocalDb().failedSyncOps ?? []).length,
  };
}

export function dismissFailedSyncOp(key: string): void {
  autoAttemptedPermanentSyncKeys.delete(key);
  mutateLocalDb((draft) => {
    draft.failedSyncOps = (draft.failedSyncOps ?? []).filter((f) => f.key !== key);
  });
  notifySyncHealthListeners();
}

export function getPendingLocalSyncCount(): number {
  return readLocalDb().pendingSyncOps.length;
}

export function subscribePendingLocalSyncCount(onChange: (count: number) => void): () => void {
  onChange(getPendingLocalSyncCount());
  return subscribeLocalDb(() => {
    onChange(getPendingLocalSyncCount());
  });
}

export async function syncPendingLocalOpsToCloud(options?: { force?: boolean }): Promise<{
  synced: number;
  remaining: number;
  quotaBlocked: boolean;
  failedCount: number;
}> {
  if (syncInProgress) {
    return {
      synced: 0,
      remaining: readLocalDb().pendingSyncOps.length,
      quotaBlocked: isFirestoreQuotaExceeded(),
      failedCount: (readLocalDb().failedSyncOps ?? []).length,
    };
  }
  const force = Boolean(options?.force);
  const initialOps = sortPendingOpsByDependency(readLocalDb().pendingSyncOps);
  if (initialOps.length === 0) {
    lastCloudSyncAtMs = Date.now();
    notifySyncHealthListeners();
    return {
      synced: 0,
      remaining: 0,
      quotaBlocked: isFirestoreQuotaExceeded(),
      failedCount: (readLocalDb().failedSyncOps ?? []).length,
    };
  }
  if (force) {
    clearFirestoreQuotaExceeded();
  }

  syncInProgress = true;
  notifySyncHealthListeners();
  let synced = 0;

  try {
    for (const op of initialOps) {
      const nowMs = Date.now();
      if (!isPendingOpReadyForRetry(op, nowMs, force)) {
        continue;
      }
      const dbState = readLocalDb();
      try {
        const runSingleSyncOp = async () => {
          switch (op.entity) {
          case 'adminCredentials': {
            if (dbState.adminCredentials) {
              await setDoc(doc(db, 'settings', 'adminCredentials'), {
                adminId: dbState.adminCredentials.adminId,
                passwordHash: dbState.adminCredentials.passwordHash,
                updatedAt: serverTimestamp(),
              });
            }
            break;
          }
          case 'scoring': {
            if (dbState.scoring) {
              await setDoc(doc(db, 'settings', 'scoring'), {
                pointsPerCorrect: Number(dbState.scoring.pointsPerCorrect),
                negativeMarks: Number(dbState.scoring.negativeMarks),
                xpAttemptBase: Number(dbState.scoring.xpAttemptBase),
                xpPerCorrect: Number(dbState.scoring.xpPerCorrect),
                xpAccuracyThreshold: Number(dbState.scoring.xpAccuracyThreshold),
                xpAccuracyBonus: Number(dbState.scoring.xpAccuracyBonus),
                updatedAt: serverTimestamp(),
              });
            }
            break;
          }
          case 'platformConfig': {
            if (dbState.platformConfig) {
              await setDoc(doc(db, 'settings', 'platformConfig'), {
                ...normalizePlatformConfig(dbState.platformConfig),
                updatedAt: serverTimestamp(),
              });
            }
            break;
          }
        case 'vipInvite': {
          const inv = dbState.vipInvites[op.docId];
          if (inv) {
            const ref = doc(db, 'vipInvites', op.docId);
            const existingSnap = await getDoc(ref);
            const strategy = planSyncDocMutation({
              remoteExists: existingSnap.exists(),
              entity: 'vipInvite',
            });
            const fields = {
              loginId: inv.loginId,
              displayName: inv.displayName,
              targetPost: inv.targetPost,
              slotNumber: inv.slotNumber,
              active: Boolean(inv.active),
              passwordHash: inv.passwordHash,
              updatedAt: serverTimestamp(),
            };
            if (strategy === 'update') {
              await updateDoc(ref, fields);
            } else {
              await setDoc(ref, { ...fields, createdAt: serverTimestamp() });
            }
          }
          break;
        }
        case 'vipInviteDelete': {
          await deleteDoc(doc(db, 'vipInvites', op.docId));
          break;
        }
        case 'student': {
          const st = dbState.students[op.docId];
          if (st && st.uid !== ADMIN_PREVIEW_UID) {
            const ref = doc(db, 'students', op.docId);
            const existingSnap = await getDoc(ref);
            const strategy = planSyncDocMutation({
              remoteExists: existingSnap.exists(),
              entity: 'student',
            });
            const fields = {
              uid: st.uid,
              loginId: (st.loginId || st.uid).slice(0, 120),
              displayName: (st.displayName || 'Student').slice(0, 80),
              targetPost: (st.targetPost || 'ASO in MEA').slice(0, 80),
              slotNumber: Math.max(1, Math.min(5, Math.round(Number(st.slotNumber) || 1))),
              cohortId: 'ssc_cgl_vip',
              ...(st.targetYear ? { targetYear: String(st.targetYear).slice(0, 20) } : {}),
              ...(st.city ? { city: String(st.city).slice(0, 60) } : {}),
              ...(st.bio ? { bio: String(st.bio).slice(0, 240) } : {}),
              ...(st.physicalChecklist ? { physicalChecklist: st.physicalChecklist } : {}),
              ...(st.syllabusMastery ? { syllabusMastery: st.syllabusMastery } : {}),
              ...(st.avatarDataUrl ? { avatarDataUrl: st.avatarDataUrl } : {}),
              updatedAt: serverTimestamp(),
            };
            if (strategy === 'update') {
              await updateDoc(ref, fields);
            } else {
              await setDoc(ref, { ...fields, createdAt: serverTimestamp() });
            }
          }
          break;
        }
        case 'leaderboard': {
          const lb = dbState.leaderboard[op.docId];
          if (lb && lb.uid !== ADMIN_PREVIEW_UID) {
            await setDoc(doc(db, 'leaderboard', op.docId), {
              uid: lb.uid,
              displayName: (lb.displayName || 'Student').slice(0, 80),
              targetPost: (lb.targetPost || 'ASO in MEA').slice(0, 80),
              cohortId: 'ssc_cgl_vip',
              totalXp: Math.max(-10000, Math.min(1000000, Number(lb.totalXp) || 0)),
              testsAttempted: Math.max(0, Math.min(10000, Math.round(Number(lb.testsAttempted) || 0))),
              bestScore: Math.max(-200, Math.min(1000, Number(lb.bestScore) || 0)),
              avgAccuracy: Math.max(0, Math.min(100, Number(lb.avgAccuracy) || 0)),
              totalTimeSec: Math.max(0, Math.min(100000000, Number(lb.totalTimeSec) || 0)),
              updatedAt: serverTimestamp(),
            });
          }
          break;
        }
        case 'question': {
          const qDoc = dbState.questions[op.docId];
          if (qDoc) {
            const ref = doc(db, 'questions', op.docId);
            const existingSnap = await getDoc(ref);
            const strategy = planSyncDocMutation({
              remoteExists: existingSnap.exists(),
              entity: 'question',
            });
            const safeCreatedBy = sanitizeFirestoreRuleId(qDoc.createdBy, 'local_sync');
            const safeOptionsEn =
              Array.isArray(qDoc.optionsEn) && qDoc.optionsEn.length === 4
                ? qDoc.optionsEn
                : ['Option A', 'Option B', 'Option C', 'Option D'];
            const safeQDoc: QuestionInput = {
              ...qDoc,
              optionsEn: safeOptionsEn as [string, string, string, string],
              correctIndex: Math.max(0, Math.min(3, Math.round(Number(qDoc.correctIndex) || 0))) as 0 | 1 | 2 | 3,
            };
            const writeQuestion = async (includeExtendedMeta: boolean) => {
              const payload = buildQuestionWritePayload(safeQDoc, safeCreatedBy, includeExtendedMeta);
              if (strategy === 'update') {
                const { createdAt: _ignoreCreatedAt, createdBy: _ignoreCreatedBy, ...updateFields } =
                  payload;
                await updateDoc(ref, updateFields);
              } else {
                await setDoc(ref, payload);
              }
            };
            try {
              await writeQuestion(true);
            } catch (firstErr) {
              const msg = firstErr instanceof Error ? firstErr.message.toLowerCase() : '';
              if (msg.includes('permission') || msg.includes('denied')) {
                await writeQuestion(false);
              } else {
                throw firstErr;
              }
            }
          }
          break;
        }
        case 'questionDelete': {
          await deleteDoc(doc(db, 'questions', op.docId));
          break;
        }
        case 'test': {
          const tDoc = dbState.tests[op.docId];
          if (tDoc) {
            const validQuestionIds = (Array.isArray(tDoc.questionIds) ? tDoc.questionIds : [])
              .filter((qid): qid is string => typeof qid === 'string' && /^[a-zA-Z0-9_\-]{1,128}$/.test(qid))
              .slice(0, 150);
            if (validQuestionIds.length === 0) {
              break;
            }
            const ref = doc(db, 'tests', op.docId);
            const existingSnap = await getDoc(ref);
            const strategy = planSyncDocMutation({
              remoteExists: existingSnap.exists(),
              entity: 'test',
            });
            const cleanTitle = (tDoc.title || 'Mock Test').trim().slice(0, 120);
            const cleanScope = (tDoc.subjectScope || 'full').trim().slice(0, 40);
            const fields = {
              title: cleanTitle.length >= 2 ? cleanTitle : 'Mock Test',
              subjectScope: cleanScope.length >= 2 ? cleanScope : 'full',
              durationMinutes: Math.max(1, Math.min(240, Math.round(Number(tDoc.durationMinutes) || 15))),
              positiveMarks: Math.max(0, Math.min(20, Number(tDoc.positiveMarks) || 2)),
              negativeMarks: Math.max(0, Math.min(10, Number(tDoc.negativeMarks) || 0.5)),
              questionIds: validQuestionIds,
              questionCount: validQuestionIds.length,
              published: Boolean(tDoc.published),
              ...(tDoc.examMode === 'standard' || tDoc.examMode === 'tier1_sectional'
                ? { examMode: tDoc.examMode }
                : {}),
              ...(tDoc.topicTag ? { topicTag: String(tDoc.topicTag).slice(0, 80) } : {}),
              ...(Array.isArray(tDoc.sectionOrder) ? { sectionOrder: tDoc.sectionOrder.slice(0, 4) } : {}),
              ...(typeof tDoc.sectionDurationSec === 'number' && Number.isFinite(tDoc.sectionDurationSec)
                ? { sectionDurationSec: Math.max(60, Math.min(7200, Math.round(tDoc.sectionDurationSec))) }
                : {}),
              updatedAt: serverTimestamp(),
            };
            if (strategy === 'update') {
              await updateDoc(ref, fields);
            } else {
              await setDoc(ref, {
                ...fields,
                createdBy: sanitizeFirestoreRuleId(tDoc.createdBy, 'local_sync'),
                createdAt: serverTimestamp(),
              });
            }
          }
          break;
        }
        case 'testDelete': {
          await deleteDoc(doc(db, 'tests', op.docId));
          break;
        }
        case 'attempt': {
          const att = dbState.attempts[op.docId];
          if (att && att.uid !== ADMIN_PREVIEW_UID) {
            const attemptRef = doc(db, 'attempts', op.docId);
            const existingAttempt = await getDoc(attemptRef);
            if (existingAttempt.exists()) {
              break;
            }
            const cleanSectionStats: Record<string, { correct: number; wrong: number; skipped: number; timeSec: number }> = {};
            const allowedSections = ['quant', 'reasoning', 'english', 'ga'] as const;
            for (const sec of allowedSections) {
              const s = att.sectionStats?.[sec];
              if (s) {
                cleanSectionStats[sec] = {
                  correct: Math.max(0, Math.min(100, Math.round(Number(s.correct) || 0))),
                  wrong: Math.max(0, Math.min(100, Math.round(Number(s.wrong) || 0))),
                  skipped: Math.max(0, Math.min(100, Math.round(Number(s.skipped) || 0))),
                  timeSec: Math.max(0, Math.min(20000, Math.round(Number(s.timeSec) || 0))),
                };
              }
            }
            const batch = writeBatch(db);
            batch.set(attemptRef, {
              uid: sanitizeFirestoreRuleId(att.uid, op.uid || 'student'),
              studentName: (att.studentName || 'Student').slice(0, 80),
              testId: sanitizeFirestoreRuleId(att.testId, 'ssc_test_local'),
              testTitle: (att.testTitle || 'Mock Test').slice(0, 120),
              subjectScope: (att.subjectScope || 'full').slice(0, 40),
              ...(att.topicTag ? { topicTag: String(att.topicTag).slice(0, 80) } : {}),
              score: Math.max(-200, Math.min(1000, Number(att.score) || 0)),
              maxScore: Math.max(0, Math.min(1000, Number(att.maxScore) || 0)),
              accuracy: Math.max(0, Math.min(100, Number(att.accuracy) || 0)),
              correctCount: Math.max(0, Math.min(200, Math.round(Number(att.correctCount) || 0))),
              wrongCount: Math.max(0, Math.min(200, Math.round(Number(att.wrongCount) || 0))),
              skippedCount: Math.max(0, Math.min(200, Math.round(Number(att.skippedCount) || 0))),
              totalTimeSec: Math.max(0, Math.min(30000, Math.round(Number(att.totalTimeSec) || 0))),
              xpEarned: Math.max(0, Math.min(5000, Number(att.xpEarned) || 0)),
              sectionStats: cleanSectionStats,
              createdAt: serverTimestamp(),
            });
            const responses = Object.values(dbState.attemptResponses[op.docId] ?? {});
            for (const r of responses) {
              const safeQId = sanitizeFirestoreRuleId(r.questionId, '');
              if (!safeQId) continue;
              batch.set(doc(db, 'attempts', op.docId, 'responses', safeQId), {
                uid: sanitizeFirestoreRuleId(att.uid, op.uid || 'student'),
                questionId: safeQId,
                selectedIndex: Math.max(-1, Math.min(3, Math.round(Number(r.selectedIndex) ?? -1))),
                isCorrect: Boolean(r.isCorrect),
                timeSpentSec: Math.max(0, Math.min(3600, Math.round(Number(r.timeSpentSec) || 0))),
                markedForReview: Boolean(r.markedForReview),
                createdAt: serverTimestamp(),
              });
            }
            await batch.commit();
          }
          break;
        }
        case 'revisionItem': {
          const itemUid = op.uid;
          const item = itemUid ? dbState.revisionVault[itemUid]?.[op.docId] : undefined;
          if (item && itemUid && itemUid !== ADMIN_PREVIEW_UID) {
            const ref = doc(db, 'students', itemUid, 'revisionVault', op.docId);
            const existingSnap = await getDoc(ref);
            const strategy = planSyncDocMutation({
              remoteExists: existingSnap.exists(),
              entity: 'revisionItem',
            });
            const cleanLastSelected = Math.max(-1, Math.min(3, Math.round(Number(item.lastSelectedIndex) ?? -1)));
            const cleanTitle = (item.testTitle || 'Mock Test').slice(0, 120);
            if (strategy === 'update') {
              await updateDoc(ref, {
                testTitle: cleanTitle,
                lastSelectedIndex: cleanLastSelected,
                mastered: Boolean(item.mastered),
                ...(item.aiDeepNote ? { aiDeepNote: String(item.aiDeepNote).slice(0, 6000) } : {}),
                updatedAt: serverTimestamp(),
              });
            } else {
              const parentStudentSnap = await getDoc(doc(db, 'students', itemUid));
              if (!parentStudentSnap.exists()) {
                break;
              }
              await setDoc(ref, {
                uid: itemUid,
                questionId: sanitizeFirestoreRuleId(item.questionId || op.docId, op.docId),
                testId: sanitizeFirestoreRuleId(item.testId, 'ssc_test_local'),
                testTitle: cleanTitle,
                subject: item.subject,
                lastSelectedIndex: cleanLastSelected,
                mastered: Boolean(item.mastered),
                ...(item.aiDeepNote ? { aiDeepNote: String(item.aiDeepNote).slice(0, 6000) } : {}),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          }
          break;
        }
        case 'revisionItemDelete': {
          if (op.uid && op.uid !== ADMIN_PREVIEW_UID) {
            await deleteDoc(doc(db, 'students', op.uid, 'revisionVault', op.docId));
          }
          break;
        }
        case 'task': {
          const taskDoc = dbState.tasks[op.docId];
          if (taskDoc) {
            const ref = doc(db, 'tasks', op.docId);
            const existingSnap = await getDoc(ref);
            const strategy = planSyncDocMutation({
              remoteExists: existingSnap.exists(),
              entity: 'task',
            });
            const cleanTitle = (taskDoc.title || 'Daily Task').trim().slice(0, 120);
            const cleanDesc = (taskDoc.description || 'Complete target mocks').trim().slice(0, 500);
            const cleanDue = (taskDoc.dueDate || getLocalDateKey().replace(/_/g, '-')).slice(0, 32);
            const fields = {
              title: cleanTitle.length >= 2 ? cleanTitle : 'Daily Task',
              description: cleanDesc.length >= 2 ? cleanDesc : 'Complete target mocks',
              targetTests: Math.max(1, Math.min(50, Math.round(Number(taskDoc.targetTests) || 1))),
              targetSubject: taskDoc.targetSubject || 'all',
              bonusXp: Math.max(1, Math.min(2000, Number(taskDoc.bonusXp) || 25)),
              dueDate: cleanDue.length >= 4 ? cleanDue : '2026-12-31',
              active: Boolean(taskDoc.active),
              updatedAt: serverTimestamp(),
            };
            if (strategy === 'update') {
              await updateDoc(ref, fields);
            } else {
              await setDoc(ref, { ...fields, createdAt: serverTimestamp() });
            }
          }
          break;
        }
        case 'taskDelete': {
          await deleteDoc(doc(db, 'tasks', op.docId));
          break;
        }
        case 'xpLedger': {
          const ledgerDoc = dbState.xpLedger[op.docId];
          if (ledgerDoc && ledgerDoc.uid !== ADMIN_PREVIEW_UID) {
            const ledgerRef = doc(db, 'xpLedger', op.docId);
            const existingLedger = await getDoc(ledgerRef);
            if (existingLedger.exists()) {
              break;
            }
            const cleanReason = (ledgerDoc.reason || 'XP Awarded').trim().slice(0, 200);
            await setDoc(ledgerRef, {
              uid: sanitizeFirestoreRuleId(ledgerDoc.uid, op.uid || 'student'),
              studentName: (ledgerDoc.studentName || 'Student').slice(0, 80),
              deltaXp: Math.max(-5000, Math.min(5000, Number(ledgerDoc.deltaXp) || 0)),
              reason: cleanReason.length >= 2 ? cleanReason : 'XP Awarded',
              sourceType: ledgerDoc.sourceType,
              refId: sanitizeFirestoreRuleId(ledgerDoc.refId, op.docId),
              createdBy: sanitizeFirestoreRuleId(ledgerDoc.createdBy, 'system'),
              createdAt: serverTimestamp(),
            });
          }
          break;
        }
        case 'supportTicket': {
          const tkt = dbState.supportTickets[op.docId];
          if (tkt) {
            const ref = doc(db, 'supportTickets', op.docId);
            const existingSnap = await getDoc(ref);
            const strategy = planSyncDocMutation({
              remoteExists: existingSnap.exists(),
              entity: 'supportTicket',
              status: tkt.status,
            });
            const updateFields = {
              status: tkt.status,
              resolutionNotified: Boolean(tkt.resolutionNotified),
              resolutionAcked: Boolean(tkt.resolutionAcked),
              resolvedAtMs: tkt.resolvedAtMs,
              ...(tkt.adminReply ? { adminReply: tkt.adminReply } : {}),
              updatedAt: serverTimestamp(),
            };
            if (strategy === 'update') {
              await updateDoc(ref, updateFields);
            } else if (strategy === 'create_then_resolve') {
              await setDoc(ref, {
                uid: tkt.uid,
                loginId: tkt.loginId,
                studentName: tkt.studentName,
                targetPost: tkt.targetPost,
                subject: tkt.subject,
                message: tkt.message,
                status: 'open',
                resolutionNotified: false,
                resolutionAcked: false,
                createdAtMs: tkt.createdAtMs,
                resolvedAtMs: 0,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              await updateDoc(ref, updateFields);
            } else {
              await setDoc(ref, {
                uid: tkt.uid,
                loginId: tkt.loginId,
                studentName: tkt.studentName,
                targetPost: tkt.targetPost,
                subject: tkt.subject,
                message: tkt.message,
                status: 'open',
                resolutionNotified: Boolean(tkt.resolutionNotified),
                resolutionAcked: Boolean(tkt.resolutionAcked),
                createdAtMs: tkt.createdAtMs,
                resolvedAtMs: tkt.resolvedAtMs,
                ...(tkt.adminReply ? { adminReply: tkt.adminReply } : {}),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          }
          break;
        }
        case 'reportedQuery': {
          const rq = dbState.reportedQueries[op.docId];
          if (rq) {
            const ref = doc(db, 'reportedQueries', op.docId);
            const existingSnap = await getDoc(ref);
            const strategy = planSyncDocMutation({
              remoteExists: existingSnap.exists(),
              entity: 'reportedQuery',
              status: rq.status,
            });
            const updateFields = {
              status: rq.status,
              ...(rq.adminNotes ? { adminNotes: rq.adminNotes } : {}),
              resolvedAtMs: rq.resolvedAtMs,
              updatedAt: serverTimestamp(),
            };
            if (strategy === 'update') {
              await updateDoc(ref, updateFields);
            } else if (strategy === 'create_then_resolve') {
              await setDoc(ref, {
                uid: rq.uid,
                loginId: rq.loginId,
                studentName: rq.studentName,
                questionId: rq.questionId,
                sourceContext: rq.sourceContext,
                reason: rq.reason,
                ...(rq.aiExplanationSnapshot ? { aiExplanationSnapshot: rq.aiExplanationSnapshot } : {}),
                questionSnapshot: rq.questionSnapshot,
                status: 'open',
                createdAtMs: rq.createdAtMs,
                resolvedAtMs: 0,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              await updateDoc(ref, updateFields);
            } else {
              await setDoc(ref, {
                uid: rq.uid,
                loginId: rq.loginId,
                studentName: rq.studentName,
                questionId: rq.questionId,
                sourceContext: rq.sourceContext,
                reason: rq.reason,
                ...(rq.aiExplanationSnapshot ? { aiExplanationSnapshot: rq.aiExplanationSnapshot } : {}),
                questionSnapshot: rq.questionSnapshot,
                status: 'open',
                ...(rq.adminNotes ? { adminNotes: rq.adminNotes } : {}),
                createdAtMs: rq.createdAtMs,
                resolvedAtMs: rq.resolvedAtMs,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          }
          break;
        }
        case 'dynamicQuestion': {
          const dq = dbState.dynamicQuestions?.[op.docId];
          if (dq) {
            const payload = buildQuestionWritePayload(dq, sanitizeFirestoreRuleId(dq.createdBy, 'dynamic_sync'), true);
            await setDoc(doc(db, 'dynamicQuestions', op.docId), payload);
          }
          break;
        }
        case 'dailyStats': {
          const [targetUid, targetDateKey] = op.docId.split('__');
          const ds = targetUid && targetDateKey ? dbState.dailyStats?.[targetUid]?.[targetDateKey] : undefined;
          if (ds && targetUid && targetUid !== ADMIN_PREVIEW_UID) {
            await setDoc(doc(db, 'students', targetUid, 'dailyStats', targetDateKey), {
              uid: ds.uid,
              dateKey: ds.dateKey,
              studyTimeSec: ds.studyTimeSec,
              questionsAttempted: ds.questionsAttempted,
              correctQuestions: ds.correctQuestions,
              testsCompleted: ds.testsCompleted,
              ...(typeof ds.rewardRatePct === 'number' ? { rewardRatePct: ds.rewardRatePct } : {}),
              ...(ds.subjectStats ? { subjectStats: ds.subjectStats } : {}),
              updatedAtMs: ds.updatedAtMs,
              updatedAt: serverTimestamp(),
            });
          }
          break;
        }
        case 'permanentDailyReport': {
          const rep = dbState.permanentDailyReports?.[op.docId];
          if (rep && rep.uid !== ADMIN_PREVIEW_UID) {
            await setDoc(doc(db, 'permanentDailyReports', op.docId), {
              id: rep.id,
              uid: rep.uid,
              studentName: rep.studentName,
              dateKey: rep.dateKey,
              totalStudyTimeSec: rep.totalStudyTimeSec,
              totalQuestionsPracticed: rep.totalQuestionsPracticed,
              ...(typeof rep.totalCorrectQuestions === 'number'
                ? { totalCorrectQuestions: rep.totalCorrectQuestions }
                : {}),
              testsCompleted: rep.testsCompleted,
              ...(typeof rep.accuracyPct === 'number' ? { accuracyPct: rep.accuracyPct } : {}),
              updatedAtMs: rep.updatedAtMs,
              updatedAt: serverTimestamp(),
            });
          }
          break;
        }
        case 'aiUsageStat': {
          const stat = dbState.aiUsageStats?.[op.docId];
          if (stat) {
            await setDoc(doc(db, 'aiUsageStats', op.docId), {
              id: stat.id,
              uid: stat.uid,
              studentName: stat.studentName,
              feature: stat.feature,
              model: stat.model,
              promptTokens: stat.promptTokens,
              completionTokens: stat.completionTokens,
              totalTokens: stat.totalTokens,
              callsCount: stat.callsCount,
              createdAtMs: stat.createdAtMs,
              createdAt: serverTimestamp(),
            });
          }
          break;
        }
        case 'correctedQuestionOverride': {
          const ov = dbState.correctedQuestionsBank[op.docId];
          if (ov) {
            await setDoc(doc(db, 'corrected_questions_bank', op.docId), {
              questionId: ov.questionId,
              subject: ov.subject,
              topic: ov.topic,
              difficulty: ov.difficulty,
              questionEn: ov.questionEn,
              ...(ov.questionHi ? { questionHi: ov.questionHi } : {}),
              optionsEn: ov.optionsEn,
              ...(ov.optionsHi ? { optionsHi: ov.optionsHi } : {}),
              correctIndex: ov.correctIndex,
              ...(ov.explanationEn ? { explanationEn: ov.explanationEn } : {}),
              ...(ov.explanationHi ? { explanationHi: ov.explanationHi } : {}),
              ...(ov.shortTrick ? { shortTrick: ov.shortTrick } : {}),
              updatedBy: ov.updatedBy,
              updatedAtMs: ov.updatedAtMs,
              updatedAt: serverTimestamp(),
            });
          }
          break;
        }
      }
      };

        await raceWithWriteTimeout(runSingleSyncOp(), 10_000);

        mutateLocalDb((draft) => {
          draft.pendingSyncOps = draft.pendingSyncOps.filter((item) => item.key !== op.key);
        });
        synced += 1;
        lastCloudSyncAtMs = Date.now();
        lastSyncErrorMessage = null;
      } catch (err) {
        const cls = classifySyncFailure(err);
        lastSyncErrorMessage = cls.message;
        if (cls.quotaBlocked) {
          markFirestoreQuotaExceeded(err);
          return {
            synced,
            remaining: readLocalDb().pendingSyncOps.length,
            quotaBlocked: true,
            failedCount: (readLocalDb().failedSyncOps ?? []).length,
          };
        }
        if (cls.kind === 'transient') {
          const retryOutcome = recordTransientOpRetry(op, cls.message, Date.now());
          mutateLocalDb((draft) => {
            if (retryOutcome.quarantinedOp) {
              draft.pendingSyncOps = draft.pendingSyncOps.filter((item) => item.key !== op.key);
              const existingFailed = (draft.failedSyncOps ?? []).filter((f) => f.key !== op.key);
              draft.failedSyncOps = [...existingFailed, retryOutcome.quarantinedOp];
            } else if (retryOutcome.updatedOp) {
              draft.pendingSyncOps = draft.pendingSyncOps.map((item) =>
                item.key === op.key ? retryOutcome.updatedOp! : item
              );
            }
          });
          // Stop draining on offline/network loss so subsequent ops stay untouched until online
          if (cls.code.toLowerCase().includes('unavailable') || cls.message.toLowerCase().includes('offline')) {
            return {
              synced,
              remaining: readLocalDb().pendingSyncOps.length,
              quotaBlocked: false,
              failedCount: (readLocalDb().failedSyncOps ?? []).length,
            };
          }
        } else {
          // Permanent error (validation/permission/malformed): quarantine to failedSyncOps instead of silent drop
          const quarantined = toPermanentFailedOp(op, cls.code, cls.message, Date.now());
          mutateLocalDb((draft) => {
            draft.pendingSyncOps = draft.pendingSyncOps.filter((item) => item.key !== op.key);
            const existingFailed = (draft.failedSyncOps ?? []).filter((f) => f.key !== op.key);
            draft.failedSyncOps = [...existingFailed, quarantined];
          });
        }
      }
    }
  } finally {
    syncInProgress = false;
    notifySyncHealthListeners();
  }

  return {
    synced,
    remaining: readLocalDb().pendingSyncOps.length,
    quotaBlocked: false,
    failedCount: (readLocalDb().failedSyncOps ?? []).length,
  };
}

// --- Offline Pack Caching & Admin Cohort Analytics Helpers ---

export async function cacheTestForOfflineLaunch(test: MockTestDoc): Promise<OfflineMockPack> {
  const qs = await fetchQuestionsByIds(test.questionIds);
  return saveOfflineMockPack(test, qs);
}

export async function cacheAllPublishedMocksForOffline(
  tests: MockTestDoc[]
): Promise<{ cachedTests: number; totalQuestions: number }> {
  const allNeededIds = Array.from(new Set(tests.flatMap((t) => t.questionIds)));
  const resolved = await fetchQuestionsByIds(allNeededIds);
  const res = await cacheMockCatalogForOffline({ tests, questions: resolved });
  return {
    cachedTests: res.cachedPacks,
    totalQuestions: res.cachedQuestions,
  };
}

export async function fetchAllStudentsRevisionVaultsAdmin(
  uids: string[]
): Promise<Record<string, RevisionItemDoc[]>> {
  const localDb = readLocalDb();
  const out: Record<string, RevisionItemDoc[]> = {};

  for (const uid of uids) {
    const prefix = `${uid}::`;
    const deletedQIds = localDb.deletedIds.revisionVault
      .filter((k) => k.startsWith(prefix))
      .map((k) => k.slice(prefix.length));
    let remoteItems: RevisionItemDoc[] = [];

    if (!isFirestoreQuotaExceeded()) {
      try {
        const snap = await getDocs(
          query(collection(db, 'students', uid, 'revisionVault'), where('uid', '==', uid))
        );
        remoteItems = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RevisionItemDoc, 'id'>),
        }));
      } catch {
        // Fall back cleanly to local vault snapshot
      }
    }

    out[uid] = mergeByIdWithTombstones({
      remoteItems,
      localItems: Object.values(localDb.revisionVault[uid] ?? {}),
      deletedIds: deletedQIds,
      getId: (item) => item.questionId || item.id,
    });
  }

  return out;
}

export async function createCustomMockFromBlueprintPaper(params: {
  uid: string;
  title: string;
  subjectScope: 'full' | SubjectKey;
  durationMinutes: number;
  positiveMarks: number;
  negativeMarks: number;
  questionIds: string[];
  published: boolean;
  cameraPolicy?: CameraPolicy;
  assessmentType?: AssessmentKind;
  examTier?: 'tier1' | 'tier2';
}): Promise<MockTestDoc> {
  const cleanIds = params.questionIds.slice(0, 100);
  const resolvedAssessmentType: AssessmentKind =
    params.assessmentType ??
    (params.subjectScope !== 'full'
      ? 'sectional'
      : cleanIds.length >= 90
        ? params.positiveMarks >= 3 || params.examTier === 'tier2'
          ? 'tier2_full_mock'
          : 'tier1_full_mock'
        : 'custom_practice');
  const id = await createMockTest({
    title: params.title.trim().slice(0, 120) || 'Blueprint Custom Mock',
    subjectScope: params.subjectScope,
    durationMinutes: Math.max(1, Math.min(240, Math.round(params.durationMinutes))),
    positiveMarks: Number(params.positiveMarks),
    negativeMarks: Number(params.negativeMarks),
    questionIds: cleanIds,
    published: params.published,
    ...(params.cameraPolicy ? { cameraPolicy: params.cameraPolicy } : {}),
    ...(params.examTier ? { examTier: params.examTier } : {}),
    assessmentType: resolvedAssessmentType,
    createdBy: params.uid,
  });

  const created = await fetchMockTestById(id);
  if (created) {
    return created;
  }
  return {
    id,
    title: params.title.trim().slice(0, 120),
    subjectScope: params.subjectScope,
    durationMinutes: Math.max(1, Math.min(240, Math.round(params.durationMinutes))),
    positiveMarks: Number(params.positiveMarks),
    negativeMarks: Number(params.negativeMarks),
    questionIds: cleanIds,
    questionCount: cleanIds.length,
    published: params.published,
    ...(params.cameraPolicy ? { cameraPolicy: params.cameraPolicy } : {}),
    ...(params.examTier ? { examTier: params.examTier } : {}),
    assessmentType: resolvedAssessmentType,
    createdBy: params.uid,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

// --- Reported Queries, Question Overrides & Pop-up Reward XP ---

export function subscribeCorrectedQuestionsBank(
  onChange: (overrides: Record<string, CorrectedQuestionOverrideDoc>) => void
): Unsubscribe {
  let latestRemote: Record<string, CorrectedQuestionOverrideDoc> = {};

  const emit = () => {
    const localDb = readLocalDb();
    onChange({
      ...latestRemote,
      ...localDb.correctedQuestionsBank,
    });
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = query(
    collection(db, 'corrected_questions_bank'),
    where('subject', 'in', ['quant', 'reasoning', 'english', 'ga'])
  );
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      const next: Record<string, CorrectedQuestionOverrideDoc> = {};
      for (const d of snap.docs) {
        const data = d.data() as CorrectedQuestionOverrideDoc;
        next[d.id] = { ...data, id: d.id, questionId: data.questionId || d.id };
      }
      latestRemote = next;
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, 'corrected_questions_bank');
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export async function submitReportedQuery(params: {
  uid: string;
  loginId: string;
  studentName: string;
  question: QuestionDoc;
  sourceContext: string;
  reason: string;
  aiExplanationSnapshot?: string;
}): Promise<ReportedQueryDoc> {
  const cleanReason = params.reason.trim().slice(0, 1000);
  if (!cleanReason) {
    throw new DomainValidationError('Please describe the issue with this question or explanation.');
  }
  // Deduplicate open report drafts: if this student already has an open report for this exact question,
  // replace/update that canonical open report in place instead of creating duplicate drafts.
  const existingOpen = findExistingOpenReportForQuestion(
    Object.values(readLocalDb().reportedQueries),
    params.uid,
    params.question.id
  );
  const id = existingOpen?.id ?? makeId('rq');
  const nowMs = Date.now();
  const snap: ReportedQueryDoc['questionSnapshot'] = {
    subject: params.question.subject,
    topic: (params.question.topic || 'General').slice(0, 80),
    difficulty: params.question.difficulty || 'medium',
    questionEn: (params.question.questionEn || '').slice(0, 2000),
    ...(params.question.questionHi ? { questionHi: params.question.questionHi.slice(0, 2000) } : {}),
    optionsEn: [
      (params.question.optionsEn[0] ?? '').slice(0, 500),
      (params.question.optionsEn[1] ?? '').slice(0, 500),
      (params.question.optionsEn[2] ?? '').slice(0, 500),
      (params.question.optionsEn[3] ?? '').slice(0, 500),
    ],
    ...(params.question.optionsHi && params.question.optionsHi.length === 4
      ? {
          optionsHi: [
            (params.question.optionsHi[0] ?? '').slice(0, 500),
            (params.question.optionsHi[1] ?? '').slice(0, 500),
            (params.question.optionsHi[2] ?? '').slice(0, 500),
            (params.question.optionsHi[3] ?? '').slice(0, 500),
          ] as [string, string, string, string],
        }
      : {}),
    correctIndex: params.question.correctIndex,
    ...(params.question.explanationEn
      ? { explanationEn: params.question.explanationEn.slice(0, 3000) }
      : {}),
    ...(params.question.explanationHi
      ? { explanationHi: params.question.explanationHi.slice(0, 3000) }
      : {}),
    ...(params.question.shortTrick
      ? { shortTrick: params.question.shortTrick.slice(0, 1500) }
      : {}),
  };

  const docData: ReportedQueryDoc = {
    id,
    uid: params.uid,
    loginId: (params.loginId || params.uid).slice(0, 120),
    studentName: (params.studentName || 'Aspirant').slice(0, 80),
    questionId: params.question.id,
    sourceContext: (params.sourceContext || 'Review').slice(0, 160),
    reason: cleanReason,
    ...(params.aiExplanationSnapshot
      ? { aiExplanationSnapshot: params.aiExplanationSnapshot.slice(0, 6000) }
      : {}),
    questionSnapshot: snap,
    status: 'open',
    createdAtMs: existingOpen?.createdAtMs ?? nowMs,
    resolvedAtMs: 0,
    createdAt: existingOpen?.createdAt ?? nowMs,
    updatedAt: nowMs,
  };

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      draft.reportedQueries[id] = docData;
    });
    return docData;
  };

  return executeWriteWithLocalFallback({
    tryRemote: async () => {
      const ref = doc(db, 'reportedQueries', id);
      if (existingOpen) {
        const remoteSnap = await getDoc(ref).catch(() => null);
        if (remoteSnap?.exists()) {
          await updateDoc(ref, {
            sourceContext: docData.sourceContext,
            reason: docData.reason,
            ...(docData.aiExplanationSnapshot
              ? { aiExplanationSnapshot: docData.aiExplanationSnapshot }
              : {}),
            questionSnapshot: docData.questionSnapshot,
            updatedAt: serverTimestamp(),
          });
          return applyLocal();
        }
      }
      await setDoc(ref, {
        uid: docData.uid,
        loginId: docData.loginId,
        studentName: docData.studentName,
        questionId: docData.questionId,
        sourceContext: docData.sourceContext,
        reason: docData.reason,
        ...(docData.aiExplanationSnapshot
          ? { aiExplanationSnapshot: docData.aiExplanationSnapshot }
          : {}),
        questionSnapshot: docData.questionSnapshot,
        status: 'open',
        createdAtMs: docData.createdAtMs,
        resolvedAtMs: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return applyLocal();
    },
    applyLocal,
    op: { entity: 'reportedQuery', docId: id },
  });
}

export function subscribeReportedQueries(
  onChange: (reports: ReportedQueryDoc[]) => void
): Unsubscribe {
  const path = 'reportedQueries';
  let latestRemote: ReportedQueryDoc[] = [];

  const emit = () => {
    const localDb = readLocalDb();
    const merged = mergeByIdWithTombstones({
      remoteItems: latestRemote,
      localItems: Object.values(localDb.reportedQueries),
      getId: (r) => r.id,
    }).sort((a, b) => {
      if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
      return (b.createdAtMs || 0) - (a.createdAtMs || 0);
    });
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = query(collection(db, 'reportedQueries'), where('status', 'in', ['open', 'resolved']));
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ReportedQueryDoc, 'id'>),
      }));
      emit();
    },
    (err) => {
      handleSubscriptionError(err, OperationType.LIST, path);
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export async function resolveReportedQueryWithOverride(params: {
  reportId?: string;
  questionId: string;
  updatedBy: string;
  override: {
    subject: SubjectKey;
    topic: string;
    difficulty: DifficultyLevel;
    questionEn: string;
    questionHi?: string;
    optionsEn: [string, string, string, string];
    optionsHi?: [string, string, string, string];
    correctIndex: 0 | 1 | 2 | 3;
    explanationEn?: string;
    explanationHi?: string;
    shortTrick?: string;
  };
  adminNotes?: string;
}): Promise<{ canonicalUpdated: boolean; obsoleteOverrideRemoved: boolean; resolvedReportsCount: number }> {
  const qId = params.questionId.trim();
  if (!qId) {
    throw new DomainValidationError('Missing question ID for override.');
  }
  const cleanQEn = params.override.questionEn.trim().slice(0, 2000);
  if (!cleanQEn) {
    throw new DomainValidationError('Question text (English) cannot be empty.');
  }
  const cleanOptsEn = params.override.optionsEn.map((o) => o.trim().slice(0, 500)) as [
    string,
    string,
    string,
    string,
  ];
  if (cleanOptsEn.some((o) => !o)) {
    throw new DomainValidationError('All 4 English options are required.');
  }

  const nowMs = Date.now();
  const cleanNotes = (params.adminNotes ?? '').trim().slice(0, 1000);
  const cleanQHi = params.override.questionHi?.trim().slice(0, 2000) || undefined;
  const cleanOptsHi =
    params.override.optionsHi && params.override.optionsHi.every((o) => o.trim().length > 0)
      ? (params.override.optionsHi.map((o) => o.trim().slice(0, 500)) as [
          string,
          string,
          string,
          string,
        ])
      : undefined;
  const cleanExpEn = params.override.explanationEn?.trim().slice(0, 3000) || undefined;
  const cleanExpHi = params.override.explanationHi?.trim().slice(0, 3000) || undefined;
  const cleanTrick = params.override.shortTrick?.trim().slice(0, 1500) || undefined;
  const cleanTopic = params.override.topic.trim().slice(0, 80) || 'General';
  const cleanUpdatedBy = (params.updatedBy || 'admin').slice(0, 128);

  const canonicalQuestionLocal: QuestionDoc = {
    ...(readLocalDb().questions[qId] ?? {}),
    id: qId,
    subject: params.override.subject,
    topic: cleanTopic,
    difficulty: params.override.difficulty,
    source: readLocalDb().questions[qId]?.source || 'admin_verified',
    questionEn: cleanQEn,
    ...(cleanQHi !== undefined ? { questionHi: cleanQHi } : {}),
    optionsEn: cleanOptsEn,
    ...(cleanOptsHi !== undefined ? { optionsHi: cleanOptsHi } : {}),
    correctIndex: params.override.correctIndex,
    ...(cleanExpEn !== undefined ? { explanationEn: cleanExpEn } : {}),
    ...(cleanExpHi !== undefined ? { explanationHi: cleanExpHi } : {}),
    ...(cleanTrick !== undefined ? { shortTrick: cleanTrick } : {}),
    createdBy: readLocalDb().questions[qId]?.createdBy || cleanUpdatedBy,
    createdAt: readLocalDb().questions[qId]?.createdAt ?? nowMs,
    updatedAt: nowMs,
  };

  const overrideDoc: CorrectedQuestionOverrideDoc = {
    id: qId,
    questionId: qId,
    subject: canonicalQuestionLocal.subject,
    topic: canonicalQuestionLocal.topic,
    difficulty: canonicalQuestionLocal.difficulty,
    questionEn: canonicalQuestionLocal.questionEn,
    ...(cleanQHi !== undefined ? { questionHi: cleanQHi } : {}),
    optionsEn: canonicalQuestionLocal.optionsEn,
    ...(cleanOptsHi !== undefined ? { optionsHi: cleanOptsHi } : {}),
    correctIndex: canonicalQuestionLocal.correctIndex,
    ...(cleanExpEn !== undefined ? { explanationEn: cleanExpEn } : {}),
    ...(cleanExpHi !== undefined ? { explanationHi: cleanExpHi } : {}),
    ...(cleanTrick !== undefined ? { shortTrick: cleanTrick } : {}),
    updatedBy: cleanUpdatedBy,
    updatedAtMs: nowMs,
  };

  let resolvedReportsCount = 0;

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      // 1. Update canonical question and dynamic bank copy if present
      draft.questions[qId] = canonicalQuestionLocal;
      if (draft.dynamicQuestions?.[qId]) {
        draft.dynamicQuestions[qId] = {
          ...draft.dynamicQuestions[qId],
          ...canonicalQuestionLocal,
        };
      }
      // 2. Sync globally via corrected_questions_bank so static Tier 1/2 & dynamic questions update for all students
      draft.correctedQuestionsBank[qId] = overrideDoc;
      // 3. Move matching Pending (`open`) reports cleanly to Completed (`resolved`) in place
      for (const [rId, rep] of Object.entries(draft.reportedQueries)) {
        if (rId === params.reportId || (rep.questionId === qId && rep.status === 'open')) {
          draft.reportedQueries[rId] = {
            ...rep,
            status: 'resolved',
            resolvedAtMs: nowMs,
            updatedAt: nowMs,
            ...(cleanNotes ? { adminNotes: cleanNotes } : {}),
          };
          resolvedReportsCount += 1;
        }
      }
    });
  };

  // Invalidate any IndexedDB offline test packs containing this question so students never see the stale version
  const refreshAffectedOfflinePacks = async () => {
    try {
      const packs = await listOfflineMockPacks();
      for (const pack of packs) {
        if (pack.questions.some((q) => q.id === qId)) {
          const updatedQs = pack.questions.map((q) => (q.id === qId ? canonicalQuestionLocal : q));
          await saveOfflineMockPack(pack.test, updatedQs, nowMs);
        }
      }
    } catch {
      // Non-blocking IDB refresh
    }
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      // Step 1: Update or create canonical `questions/{qId}`
      const qRef = doc(db, 'questions', qId);
      const qSnap = await getDoc(qRef).catch(() => null);
      if (qSnap && qSnap.exists()) {
        await updateDoc(qRef, {
          subject: canonicalQuestionLocal.subject,
          topic: canonicalQuestionLocal.topic,
          difficulty: canonicalQuestionLocal.difficulty,
          questionEn: canonicalQuestionLocal.questionEn,
          ...(cleanQHi ? { questionHi: cleanQHi } : {}),
          optionsEn: canonicalQuestionLocal.optionsEn,
          ...(cleanOptsHi ? { optionsHi: cleanOptsHi } : {}),
          correctIndex: canonicalQuestionLocal.correctIndex,
          ...(cleanExpEn ? { explanationEn: cleanExpEn } : {}),
          ...(cleanExpHi ? { explanationHi: cleanExpHi } : {}),
          ...(cleanTrick ? { shortTrick: cleanTrick } : {}),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(qRef, {
          subject: canonicalQuestionLocal.subject,
          topic: canonicalQuestionLocal.topic,
          difficulty: canonicalQuestionLocal.difficulty,
          source: canonicalQuestionLocal.source,
          questionEn: canonicalQuestionLocal.questionEn,
          ...(cleanQHi ? { questionHi: cleanQHi } : {}),
          optionsEn: canonicalQuestionLocal.optionsEn,
          ...(cleanOptsHi ? { optionsHi: cleanOptsHi } : {}),
          correctIndex: canonicalQuestionLocal.correctIndex,
          ...(cleanExpEn ? { explanationEn: cleanExpEn } : {}),
          ...(cleanExpHi ? { explanationHi: cleanExpHi } : {}),
          ...(cleanTrick ? { shortTrick: cleanTrick } : {}),
          createdBy: canonicalQuestionLocal.createdBy,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Step 2: Sync globally to `corrected_questions_bank/{qId}` for all students (static + dynamic banks)
      await setDoc(doc(db, 'corrected_questions_bank', qId), {
        ...overrideDoc,
        updatedAt: serverTimestamp(),
      });

      // If this question originated in `dynamicQuestions`, update that document as well
      const dynRef = doc(db, 'dynamicQuestions', qId);
      const dynSnap = await getDoc(dynRef).catch(() => null);
      if (dynSnap && dynSnap.exists()) {
        await updateDoc(dynRef, {
          subject: canonicalQuestionLocal.subject,
          topic: canonicalQuestionLocal.topic,
          difficulty: canonicalQuestionLocal.difficulty,
          questionEn: canonicalQuestionLocal.questionEn,
          ...(cleanQHi ? { questionHi: cleanQHi } : {}),
          optionsEn: canonicalQuestionLocal.optionsEn,
          ...(cleanOptsHi ? { optionsHi: cleanOptsHi } : {}),
          correctIndex: canonicalQuestionLocal.correctIndex,
          ...(cleanExpEn ? { explanationEn: cleanExpEn } : {}),
          ...(cleanExpHi ? { explanationHi: cleanExpHi } : {}),
          ...(cleanTrick ? { shortTrick: cleanTrick } : {}),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }

      // Step 3: Transition matching Pending (`open`) reports to Completed (`resolved`)
      const reportIdsToResolve = new Set<string>();
      if (params.reportId) reportIdsToResolve.add(params.reportId);
      const openReportsSnap = await getDocs(
        query(
          collection(db, 'reportedQueries'),
          where('questionId', '==', qId),
          where('status', '==', 'open')
        )
      ).catch(() => null);
      if (openReportsSnap) {
        for (const d of openReportsSnap.docs) reportIdsToResolve.add(d.id);
      }
      for (const localRep of Object.values(readLocalDb().reportedQueries)) {
        if (localRep.questionId === qId && localRep.status === 'open') {
          reportIdsToResolve.add(localRep.id);
        }
      }

      if (reportIdsToResolve.size > 0) {
        const repBatch = writeBatch(db);
        for (const rId of reportIdsToResolve) {
          repBatch.update(doc(db, 'reportedQueries', rId), {
            status: 'resolved',
            resolvedAtMs: nowMs,
            ...(cleanNotes ? { adminNotes: cleanNotes } : {}),
            updatedAt: serverTimestamp(),
          });
        }
        await repBatch.commit().catch(() => {});
      }

      applyLocal();
    },
    applyLocal,
    op: { entity: 'correctedQuestionOverride', docId: qId },
  });

  await refreshAffectedOfflinePacks();
  recordAdminAuditEntry({
    action: params.reportId ? 'report_override' : 'question_edit',
    actor: cleanUpdatedBy,
    targetId: qId,
    summary: `Synced global fix to corrected_questions_bank${params.reportId ? ` & resolved report ${params.reportId}` : ''}`,
  });
  return {
    canonicalUpdated: true,
    obsoleteOverrideRemoved: false,
    resolvedReportsCount,
  };
}

export async function dismissReportedQueryNoChange(params: {
  reportId: string;
  dismissedBy: string;
  adminNotes?: string;
}): Promise<void> {
  const nowMs = Date.now();
  const note = (params.adminNotes ?? 'Reviewed by Admin — existing answer key & question verified accurate (no change required).')
    .trim()
    .slice(0, 1000);

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      const existing = draft.reportedQueries[params.reportId];
      if (existing) {
        draft.reportedQueries[params.reportId] = {
          ...existing,
          status: 'resolved',
          adminNotes: note,
          resolvedAtMs: nowMs,
          updatedAt: nowMs,
        };
      }
    });
  };

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      await updateDoc(doc(db, 'reportedQueries', params.reportId), {
        status: 'resolved',
        adminNotes: note,
        resolvedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      });
      applyLocal();
    },
    applyLocal,
    op: { entity: 'reportedQuery', docId: params.reportId },
  });

  recordAdminAuditEntry({
    action: 'report_dismiss',
    actor: params.dismissedBy || 'admin',
    targetId: params.reportId,
    summary: `Dismissed report without mutating question (${note.slice(0, 80)})`,
  });
}

/**
 * Promotes any lingering `corrected_questions_bank` override documents into canonical `questions/{qId}`
 * and then physically hard-deletes the obsolete override documents from Firestore and local storage.
 */
export async function cleanupObsoleteQuestionOverrides(): Promise<{
  verifiedRemote: boolean;
  migratedCount: number;
  deletedOverrides: number;
  error?: string;
}> {
  if (isFirestoreQuotaExceeded() || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return {
      verifiedRemote: false,
      migratedCount: 0,
      deletedOverrides: 0,
      error: 'Firestore unavailable; remote override cleanup skipped.',
    };
  }
  try {
    const ovSnap = await getDocs(
      query(
        collection(db, 'corrected_questions_bank'),
        where('subject', 'in', ['quant', 'reasoning', 'english', 'ga'])
      )
    );
    let migratedCount = 0;
    let deletedOverrides = 0;
    const nowMs = Date.now();

    for (const d of ovSnap.docs) {
      const ov = d.data() as CorrectedQuestionOverrideDoc;
      const qId = ov.questionId || d.id;
      const qRef = doc(db, 'questions', qId);
      const qSnap = await getDoc(qRef).catch(() => null);

      if (qSnap?.exists()) {
        await updateDoc(qRef, {
          subject: ov.subject,
          topic: ov.topic,
          difficulty: ov.difficulty,
          questionEn: ov.questionEn,
          ...(ov.questionHi ? { questionHi: ov.questionHi } : {}),
          optionsEn: ov.optionsEn,
          ...(ov.optionsHi ? { optionsHi: ov.optionsHi } : {}),
          correctIndex: ov.correctIndex,
          ...(ov.explanationEn ? { explanationEn: ov.explanationEn } : {}),
          ...(ov.explanationHi ? { explanationHi: ov.explanationHi } : {}),
          ...(ov.shortTrick ? { shortTrick: ov.shortTrick } : {}),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(qRef, {
          subject: ov.subject,
          topic: ov.topic,
          difficulty: ov.difficulty,
          source: 'admin_verified',
          questionEn: ov.questionEn,
          ...(ov.questionHi ? { questionHi: ov.questionHi } : {}),
          optionsEn: ov.optionsEn,
          ...(ov.optionsHi ? { optionsHi: ov.optionsHi } : {}),
          correctIndex: ov.correctIndex,
          ...(ov.explanationEn ? { explanationEn: ov.explanationEn } : {}),
          ...(ov.explanationHi ? { explanationHi: ov.explanationHi } : {}),
          ...(ov.shortTrick ? { shortTrick: ov.shortTrick } : {}),
          createdBy: ov.updatedBy || 'admin',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      migratedCount += 1;

      // Only delete obsolete override doc AFTER canonical question write succeeds
      await deleteDoc(d.ref);
      deletedOverrides += 1;

      mutateLocalDb((draft) => {
        draft.questions[qId] = {
          ...(draft.questions[qId] ?? {}),
          id: qId,
          subject: ov.subject,
          topic: ov.topic,
          difficulty: ov.difficulty,
          source: draft.questions[qId]?.source || 'admin_verified',
          questionEn: ov.questionEn,
          ...(ov.questionHi ? { questionHi: ov.questionHi } : {}),
          optionsEn: ov.optionsEn,
          ...(ov.optionsHi ? { optionsHi: ov.optionsHi } : {}),
          correctIndex: ov.correctIndex,
          ...(ov.explanationEn ? { explanationEn: ov.explanationEn } : {}),
          ...(ov.explanationHi ? { explanationHi: ov.explanationHi } : {}),
          ...(ov.shortTrick ? { shortTrick: ov.shortTrick } : {}),
          createdBy: draft.questions[qId]?.createdBy || ov.updatedBy || 'admin',
          updatedAt: nowMs,
        };
        delete draft.correctedQuestionsBank[qId];
      });
      removeLocalCorrectedOverride(qId);
    }

    return {
      verifiedRemote: true,
      migratedCount,
      deletedOverrides,
    };
  } catch (err) {
    if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    return {
      verifiedRemote: false,
      migratedCount: 0,
      deletedOverrides: 0,
      error: err instanceof Error ? err.message : 'Failed to clean up obsolete question overrides.',
    };
  }
}

/**
 * Safely deduplicates canonical questions:
 * 1. Remaps any MockTestDoc `questionIds` pointing to duplicates -> canonical ID and confirms saves FIRST.
 * 2. Hard-deletes duplicate `questions/{dupId}` documents across Firestore, local DB, and IndexedDB.
 */
export async function deduplicateCanonicalQuestions(): Promise<{
  verifiedRemote: boolean;
  duplicateGroupsFound: number;
  updatedTestsCount: number;
  deletedQuestionsCount: number;
  error?: string;
}> {
  if (isFirestoreQuotaExceeded() || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return {
      verifiedRemote: false,
      duplicateGroupsFound: 0,
      updatedTestsCount: 0,
      deletedQuestionsCount: 0,
      error: 'Firestore unavailable; remote question deduplication skipped.',
    };
  }
  try {
    const [qSnap, tSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'questions'),
          where('subject', 'in', ['quant', 'reasoning', 'english', 'ga'])
        )
      ),
      getDocs(query(collection(db, 'tests'), where('published', 'in', [true, false]))),
    ]);

    const remoteQuestions = mapNormalizedQuestions(
      qSnap.docs.map((d) => ({ id: d.id, raw: d.data() as Record<string, unknown> }))
    );
    const remoteTests = tSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<MockTestDoc, 'id'>),
    }));
    const starterSet = new Set(STARTER_QUESTIONS.map((s) => s.seedId));

    const plan = planDuplicateQuestionCleanup({
      questions: remoteQuestions,
      tests: remoteTests,
      starterQuestionIds: starterSet,
    });

    if (plan.duplicateQuestionIdsToDelete.length === 0) {
      return {
        verifiedRemote: true,
        duplicateGroupsFound: 0,
        updatedTestsCount: 0,
        deletedQuestionsCount: 0,
      };
    }

    // Step 1: Update all dependent mock tests BEFORE deleting any duplicate question
    for (const u of plan.updatedTests) {
      await updateDoc(doc(db, 'tests', u.testId), {
        questionIds: u.nextQuestionIds,
        questionCount: u.nextQuestionIds.length,
        updatedAt: serverTimestamp(),
      });
      mutateLocalDb((draft) => {
        if (draft.tests[u.testId]) {
          draft.tests[u.testId] = {
            ...draft.tests[u.testId],
            questionIds: u.nextQuestionIds,
            questionCount: u.nextQuestionIds.length,
            updatedAt: Date.now(),
          };
        }
      });
    }

    // Step 2: Hard-delete duplicate question documents in Firestore batches
    for (let i = 0; i < plan.duplicateQuestionIdsToDelete.length; i += 400) {
      const slice = plan.duplicateQuestionIdsToDelete.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const dupId of slice) {
        batch.delete(doc(db, 'questions', dupId));
        batch.delete(doc(db, 'corrected_questions_bank', dupId));
      }
      await batch.commit();
    }

    mutateLocalDb((draft) => {
      for (const dupId of plan.duplicateQuestionIdsToDelete) {
        delete draft.questions[dupId];
        delete draft.correctedQuestionsBank[dupId];
        if (starterSet.has(dupId)) {
          draft.deletedIds.questions = addTombstone(draft.deletedIds.questions, dupId);
        }
      }
    });

    return {
      verifiedRemote: true,
      duplicateGroupsFound: plan.duplicateGroupCount,
      updatedTestsCount: plan.updatedTests.length,
      deletedQuestionsCount: plan.duplicateQuestionIdsToDelete.length,
    };
  } catch (err) {
    if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    return {
      verifiedRemote: false,
      duplicateGroupsFound: 0,
      updatedTestsCount: 0,
      deletedQuestionsCount: 0,
      error: err instanceof Error ? err.message : 'Failed to deduplicate questions.',
    };
  }
}

export interface ClientHardCleanupSummary {
  removedLocalStorageKeys: number;
  prunedOfflinePacks: number;
  prunedOfflineDrafts: number;
  prunedAiCacheEntries: number;
  prunedTombstones: number;
  deletedBrowserCaches: number;
}

/**
 * Safely purges stale/obsolete client-side storage (localStorage legacy keys, past-day daily markers,
 * removed Dev Studio keys, expired drafts & repo caches, stale IndexedDB offline packs/AI cache,
 * obsolete tombstones, and Cache Storage entries) without ever touching permanent student history.
 */
export async function runClientStorageHardCleanup(options?: {
  validTestIds?: ReadonlySet<string>;
  attempts?: readonly TestAttemptDoc[];
}): Promise<ClientHardCleanupSummary> {
  const nowMs = Date.now();
  const localDb = readLocalDb();
  const validTestIds =
    options?.validTestIds ??
    new Set([
      ...STARTER_TESTS.map((t) => t.seedId),
      ...Object.keys(localDb.tests),
    ]);
  const completedMap = buildCompletedAttemptTimestampMap(
    options?.attempts ?? Object.values(localDb.attempts)
  );

  let removedLocalStorageKeys = 0;
  if (typeof localStorage !== 'undefined') {
    try {
      const entries: Array<{ key: string; value: string | null }> = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (!key) continue;
        entries.push({ key, value: localStorage.getItem(key) });
      }
      const plan = planLocalStorageHardCleanup({
        entries,
        todayDateKey: getLocalDateKey(new Date(nowMs)),
        nowMs,
        validTestIds,
        completedTestTimestampsByUid: completedMap,
      });
      for (const k of plan.keysToDelete) {
        localStorage.removeItem(k);
        removedLocalStorageKeys += 1;
      }
    } catch {
      // Ignore storage access errors
    }
  }

  const [prunedOfflinePacks, prunedOfflineDrafts, prunedAiCacheEntries, cacheReport] =
    await Promise.all([
      pruneStaleOfflineMockPacks(validTestIds).catch(() => 0),
      pruneExpiredOfflineExamDrafts({
        maxAgeMs: MAX_EXAM_DRAFT_AGE_MS,
        nowMs,
        validTestIds,
        completedTestTimestampsByUid: completedMap,
      }).catch(() => 0),
      pruneExpiredAiCache(MAX_AI_CACHE_AGE_MS, nowMs).catch(() => 0),
      typeof caches !== 'undefined'
        ? cleanupObsoleteAppCaches(caches, { activeCacheNames: [] }).catch(() => ({
            deleted: [] as string[],
            kept: [] as string[],
          }))
        : Promise.resolve({ deleted: [] as string[], kept: [] as string[] }),
    ]);

  const { prunedCount: prunedTombstones } = pruneObsoleteLocalTombstones({
    starterQuestionIds: new Set(STARTER_QUESTIONS.map((s) => s.seedId)),
    starterTestIds: new Set(STARTER_TESTS.map((t) => t.seedId)),
    starterTaskIds: new Set(STARTER_TASKS.map((t) => t.seedId)),
  });

  return {
    removedLocalStorageKeys,
    prunedOfflinePacks,
    prunedOfflineDrafts,
    prunedAiCacheEntries,
    prunedTombstones,
    deletedBrowserCaches: cacheReport.deleted.length,
  };
}

export interface GlobalHardCleanupReport {
  client: ClientHardCleanupSummary;
  legacyPlaintext: { verifiedRemote: boolean; checked: number; purged: number; error?: string };
  obsoleteOverrides: {
    verifiedRemote: boolean;
    migratedCount: number;
    deletedOverrides: number;
    error?: string;
  };
  duplicateQuestions: {
    verifiedRemote: boolean;
    duplicateGroupsFound: number;
    updatedTestsCount: number;
    deletedQuestionsCount: number;
    error?: string;
  };
  temporaryGroupRoomsFirestore: {
    verifiedRemote: boolean;
    purgedRoomIds: string[];
    preservedCount: number;
    error?: string;
  };
  serverGateway: {
    ok: boolean;
    purgedRoomCount: number;
    preservedRooms: number;
    prunedRevokedTokens: number;
    error?: string;
  };
}

/**
 * Authoritative end-to-end Admin Hard Cleanup orchestrator across all storage layers:
 * Client (localStorage + IndexedDB + Cache Storage), Firestore (legacy plaintext fields,
 * obsolete question overrides, duplicate questions, expired temporary group rooms),
 * and Server Gateway (temporary room files + expired revoked tokens).
 * Strictly preserves all permanent historical student records.
 */
export async function runGlobalHardCleanup(options?: {
  validTestIds?: ReadonlySet<string>;
  attempts?: readonly TestAttemptDoc[];
}): Promise<GlobalHardCleanupReport> {
  const [
    client,
    legacyPlaintext,
    obsoleteOverrides,
    duplicateQuestions,
    temporaryGroupRoomsFirestore,
    serverGateway,
  ] = await Promise.all([
    runClientStorageHardCleanup(options),
    purgeLegacyPlaintextFieldsFromFirestore(),
    cleanupObsoleteQuestionOverrides(),
    deduplicateCanonicalQuestions(),
    purgeExpiredGroupRoomsFromFirestore(),
    repositoryAuthService.triggerServerHardCleanup(),
  ]);

  return {
    client,
    legacyPlaintext,
    obsoleteOverrides,
    duplicateQuestions,
    temporaryGroupRoomsFirestore,
    serverGateway,
  };
}

export async function creditPopupQuizRewardXp(params: {
  uid: string;
  studentName: string;
  targetPost: string;
  correctCount: number;
  totalCount: number;
  bonusXp: number;
  currentLeaderboard?: LeaderboardEntry;
}): Promise<number> {
  const { uid, studentName, targetPost, correctCount, totalCount, bonusXp, currentLeaderboard } =
    params;
  if (!uid || !isRealCohortStudentUid(uid)) return 0;
  const clampedXp = Math.max(0, Math.min(500, Math.round(bonusXp)));
  if (clampedXp <= 0) return 0;

  const entryId = makeId(`xp_quiz_${uid}`).slice(0, 128);
  const nowMs = Date.now();
  const ledgerDoc: XpLedgerEntryDoc = {
    id: entryId,
    uid,
    studentName: studentName.slice(0, 80) || 'Aspirant',
    deltaXp: clampedXp,
    reason: `Session Boost Quiz: ${correctCount}/${totalCount} correct (+${clampedXp} XP)`.slice(
      0,
      200
    ),
    sourceType: 'quiz_reward',
    refId: entryId,
    createdBy: uid,
    createdAt: nowMs,
  };

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      draft.xpLedger[entryId] = ledgerDoc;
      const baseLb = draft.leaderboard[uid] ?? currentLeaderboard;
      draft.leaderboard[uid] = {
        uid,
        displayName: studentName.slice(0, 80) || baseLb?.displayName || 'Aspirant',
        targetPost: targetPost.slice(0, 80) || baseLb?.targetPost || 'ASO in MEA',
        cohortId: 'ssc_cgl_vip',
        totalXp: Math.min(1000000, (baseLb?.totalXp ?? 0) + clampedXp),
        testsAttempted: baseLb?.testsAttempted ?? 0,
        bestScore: baseLb?.bestScore ?? 0,
        avgAccuracy: baseLb?.avgAccuracy ?? 0,
        totalTimeSec: baseLb?.totalTimeSec ?? 0,
        updatedAt: nowMs,
      };
    });
    return clampedXp;
  };

  return executeWriteWithLocalFallback({
    tryRemote: async () => {
      const baseLb = readLocalDb().leaderboard[uid] ?? currentLeaderboard;
      const batch = writeBatch(db);
      batch.set(doc(db, 'xpLedger', entryId), {
        uid: ledgerDoc.uid,
        studentName: ledgerDoc.studentName,
        deltaXp: ledgerDoc.deltaXp,
        reason: ledgerDoc.reason,
        sourceType: 'quiz_reward',
        refId: ledgerDoc.refId,
        createdBy: ledgerDoc.createdBy,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'leaderboard', uid), {
        uid,
        displayName: studentName.slice(0, 80) || baseLb?.displayName || 'Aspirant',
        targetPost: targetPost.slice(0, 80) || baseLb?.targetPost || 'ASO in MEA',
        cohortId: 'ssc_cgl_vip',
        totalXp: Math.min(1000000, (baseLb?.totalXp ?? 0) + clampedXp),
        testsAttempted: baseLb?.testsAttempted ?? 0,
        bestScore: baseLb?.bestScore ?? 0,
        avgAccuracy: baseLb?.avgAccuracy ?? 0,
        totalTimeSec: baseLb?.totalTimeSec ?? 0,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return applyLocal();
    },
    applyLocal,
    op: { entity: 'xpLedger', docId: entryId },
  });
}

// --- Dynamic Question Bank, Daily IST Stats, Permanent Daily Reports, AI Telemetry & Account Reset ---

export function subscribeDynamicQuestions(onChange: (questions: QuestionDoc[]) => void): Unsubscribe {
  let latestRemote: QuestionDoc[] = [];

  const emit = () => {
    const localDb = readLocalDb();
    const merged = mergeByIdWithTombstones({
      remoteItems: latestRemote,
      localItems: Object.values(localDb.dynamicQuestions ?? {}),
      deletedIds: localDb.deletedIds.questions,
      getId: (q) => q.id,
    });
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = query(
    collection(db, 'dynamicQuestions'),
    where('subject', 'in', ['quant', 'reasoning', 'english', 'ga'])
  );
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = mapNormalizedQuestions(
        snap.docs.map((d) => ({ id: d.id, raw: d.data() as Record<string, unknown> }))
      );
      emit();
    },
    () => {
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export async function saveDynamicQuestionsBatch(
  inputs: QuestionInput[],
  createdBy: string
): Promise<QuestionDoc[]> {
  if (!inputs || inputs.length === 0) return [];
  const safeActor = sanitizeFirestoreRuleId(createdBy, 'ai_dynamic');
  const nowMs = Date.now();
  const docsToSave: QuestionDoc[] = inputs.map((item) => {
    const id = makeId('dq');
    return {
      ...item,
      id,
      topic: (item.topic || 'General').slice(0, 80),
      source: (item.source || 'AI Generated').slice(0, 64),
      questionEn: item.questionEn.slice(0, 2000),
      optionsEn: item.optionsEn.map((o) => o.slice(0, 500)) as [string, string, string, string],
      createdBy: safeActor,
      createdAt: nowMs,
      updatedAt: nowMs,
    };
  });

  const applyLocal = (queueSync: boolean) => {
    mutateLocalDb((draft) => {
      if (!draft.dynamicQuestions) draft.dynamicQuestions = {};
      for (const qDoc of docsToSave) {
        draft.dynamicQuestions[qDoc.id] = qDoc;
        if (queueSync) {
          queuePendingSyncOp(draft, { entity: 'dynamicQuestion', docId: qDoc.id });
        }
      }
    });
    return docsToSave;
  };

  if (isFirestoreQuotaExceeded() || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return applyLocal(true);
  }

  try {
    for (let i = 0; i < docsToSave.length; i += 400) {
      const slice = docsToSave.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const qDoc of slice) {
        batch.set(doc(db, 'dynamicQuestions', qDoc.id), buildQuestionWritePayload(qDoc, safeActor, true));
      }
      await raceWithWriteTimeout(batch.commit(), 8000);
    }
    return applyLocal(false);
  } catch (err) {
    if (isQuotaExceededError(err) || shouldFallbackToLocalOnError(err)) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return applyLocal(true);
    }
    return applyLocal(true);
  }
}

export async function recordDailyQuestionActivity(params: {
  uid: string;
  studentName: string;
  subject?: SubjectKey;
  attemptedCount: number;
  correctCount: number;
  timeSec?: number;
  isTestCompleted?: boolean;
  sectionStats?: Partial<Record<SubjectKey, { correct: number; wrong: number; skipped: number; timeSec: number }>>;
}): Promise<void> {
  const { uid, studentName, subject, attemptedCount, correctCount, timeSec = 0, isTestCompleted = false, sectionStats } = params;
  if (!uid || uid === ADMIN_PREVIEW_UID) return;
  const safeAttempted = Math.max(0, Math.round(attemptedCount));
  const safeCorrect = Math.max(0, Math.min(safeAttempted || Math.round(correctCount), Math.round(correctCount)));
  const safeTime = Math.max(0, Math.round(timeSec));
  if (safeAttempted === 0 && safeTime === 0 && !isTestCompleted) return;

  const dateKey = getIstDateKey();
  const nowMs = Date.now();
  const reportId = `${uid}_${dateKey}`.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const localDb = readLocalDb();
  const prevDaily = localDb.dailyStats?.[uid]?.[dateKey];
  const prevSubjectStats: Partial<Record<SubjectKey, { attempted: number; correct: number }>> = {
    ...(prevDaily?.subjectStats ?? {}),
  };

  if (sectionStats) {
    (['quant', 'reasoning', 'english', 'ga'] as const).forEach((sec) => {
      const s = sectionStats[sec];
      if (!s) return;
      const att = Math.max(0, Math.round((s.correct ?? 0) + (s.wrong ?? 0)));
      const cor = Math.max(0, Math.round(s.correct ?? 0));
      if (att > 0) {
        const cur = prevSubjectStats[sec] ?? { attempted: 0, correct: 0 };
        prevSubjectStats[sec] = {
          attempted: cur.attempted + att,
          correct: cur.correct + cor,
        };
      }
    });
  } else if (subject) {
    const cur = prevSubjectStats[subject] ?? { attempted: 0, correct: 0 };
    prevSubjectStats[subject] = {
      attempted: cur.attempted + safeAttempted,
      correct: cur.correct + safeCorrect,
    };
  }

  const nextAttempted = Math.min(5000, (prevDaily?.questionsAttempted ?? 0) + safeAttempted);
  const nextCorrect = Math.min(5000, (prevDaily?.correctQuestions ?? 0) + safeCorrect);
  const nextStudyTimeSec = Math.min(86400, (prevDaily?.studyTimeSec ?? 0) + safeTime);
  const nextTestsCompleted = Math.min(500, (prevDaily?.testsCompleted ?? 0) + (isTestCompleted ? 1 : 0));

  const nextDailyDoc: DailyStatsDoc = {
    uid,
    dateKey,
    studyTimeSec: nextStudyTimeSec,
    questionsAttempted: nextAttempted,
    correctQuestions: nextCorrect,
    testsCompleted: nextTestsCompleted,
    subjectStats: prevSubjectStats,
    updatedAtMs: nowMs,
  };

  const prevPermanent = localDb.permanentDailyReports?.[reportId];
  const permStudyTime = Math.min(86400, Math.max(nextStudyTimeSec, (prevPermanent?.totalStudyTimeSec ?? 0) + safeTime));
  const permAttempted = Math.min(5000, Math.max(nextAttempted, (prevPermanent?.totalQuestionsPracticed ?? 0) + safeAttempted));
  const permCorrect = Math.min(5000, Math.max(nextCorrect, (prevPermanent?.totalCorrectQuestions ?? 0) + safeCorrect));
  const permCompleted = Math.min(500, Math.max(nextTestsCompleted, (prevPermanent?.testsCompleted ?? 0) + (isTestCompleted ? 1 : 0)));
  const permAccuracy = permAttempted > 0 ? Math.round((permCorrect / permAttempted) * 1000) / 10 : 0;

  const nextPermanentDoc: PermanentDailyReportDoc = {
    id: reportId,
    uid,
    studentName: (studentName || 'Student').slice(0, 80),
    dateKey,
    totalStudyTimeSec: permStudyTime,
    totalQuestionsPracticed: permAttempted,
    totalCorrectQuestions: permCorrect,
    testsCompleted: permCompleted,
    accuracyPct: permAccuracy,
    updatedAtMs: nowMs,
  };

  const applyLocal = (queueSync: boolean) => {
    mutateLocalDb((draft) => {
      if (!draft.dailyStats) draft.dailyStats = {};
      if (!draft.dailyStats[uid]) draft.dailyStats[uid] = {};
      draft.dailyStats[uid][dateKey] = nextDailyDoc;
      if (!draft.permanentDailyReports) draft.permanentDailyReports = {};
      draft.permanentDailyReports[reportId] = nextPermanentDoc;
      if (queueSync) {
        queuePendingSyncOp(draft, { entity: 'dailyStats', uid, docId: `${uid}__${dateKey}` });
        queuePendingSyncOp(draft, { entity: 'permanentDailyReport', uid, docId: reportId });
      }
    });
  };

  if (isFirestoreQuotaExceeded() || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    applyLocal(true);
    return;
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'students', uid, 'dailyStats', dateKey), {
      uid: nextDailyDoc.uid,
      dateKey: nextDailyDoc.dateKey,
      studyTimeSec: nextDailyDoc.studyTimeSec,
      questionsAttempted: nextDailyDoc.questionsAttempted,
      correctQuestions: nextDailyDoc.correctQuestions,
      testsCompleted: nextDailyDoc.testsCompleted,
      subjectStats: nextDailyDoc.subjectStats ?? {},
      updatedAtMs: nextDailyDoc.updatedAtMs,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'permanentDailyReports', reportId), {
      id: nextPermanentDoc.id,
      uid: nextPermanentDoc.uid,
      studentName: nextPermanentDoc.studentName,
      dateKey: nextPermanentDoc.dateKey,
      totalStudyTimeSec: nextPermanentDoc.totalStudyTimeSec,
      totalQuestionsPracticed: nextPermanentDoc.totalQuestionsPracticed,
      totalCorrectQuestions: nextPermanentDoc.totalCorrectQuestions ?? 0,
      testsCompleted: nextPermanentDoc.testsCompleted,
      accuracyPct: nextPermanentDoc.accuracyPct ?? 0,
      updatedAtMs: nextPermanentDoc.updatedAtMs,
      updatedAt: serverTimestamp(),
    });
    await raceWithWriteTimeout(batch.commit(), 6000);
    applyLocal(false);
  } catch (err) {
    if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    applyLocal(true);
  }
}

export function subscribeDailyStatsForStudent(
  uid: string,
  onChange: (statsByDate: Record<string, DailyStatsDoc>) => void
): Unsubscribe {
  const cleanUid = uid.trim();
  let latestRemote: Record<string, DailyStatsDoc> = {};

  const emit = () => {
    const localMap = readLocalDb().dailyStats?.[cleanUid] ?? {};
    const combined: Record<string, DailyStatsDoc> = { ...latestRemote };
    for (const [k, localItem] of Object.entries(localMap)) {
      const remoteItem = combined[k];
      if (!remoteItem || (localItem.updatedAtMs ?? 0) >= (remoteItem.updatedAtMs ?? 0)) {
        combined[k] = localItem;
      }
    }
    onChange(combined);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const unsubRemote =
    cleanUid && cleanUid !== ADMIN_PREVIEW_UID
      ? onSnapshot(
          query(collection(db, 'students', cleanUid, 'dailyStats'), where('uid', '==', cleanUid)),
          (snap) => {
            const next: Record<string, DailyStatsDoc> = {};
            for (const d of snap.docs) {
              next[d.id] = { ...(d.data() as DailyStatsDoc), dateKey: d.id };
            }
            latestRemote = next;
            emit();
          },
          () => {
            emit();
          }
        )
      : () => {};

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export function subscribePermanentDailyReports(
  uid: string | null,
  onChange: (reports: PermanentDailyReportDoc[]) => void
): Unsubscribe {
  let latestRemote: PermanentDailyReportDoc[] = [];

  const emit = () => {
    const localList = Object.values(readLocalDb().permanentDailyReports ?? {}).filter((r) =>
      uid ? r.uid === uid : true
    );
    const merged = mergeByIdWithTombstones({
      remoteItems: latestRemote,
      localItems: localList,
      getId: (r) => r.id,
    }).sort((a, b) => b.dateKey.localeCompare(a.dateKey) || b.updatedAtMs - a.updatedAtMs);
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const q = uid
    ? query(collection(db, 'permanentDailyReports'), where('uid', '==', uid))
    : query(collection(db, 'permanentDailyReports'), where('dateKey', '>=', '2000-01-01'));
  const unsubRemote = onSnapshot(
    q,
    (snap) => {
      latestRemote = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PermanentDailyReportDoc, 'id'>),
      }));
      emit();
    },
    () => {
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export async function updateStudentTierAndGoal(
  uid: string,
  patch: {
    selectedTier?: ExamTier;
    dailyQuestionTarget?: number;
  }
): Promise<void> {
  if (!uid) return;
  const clampedGoal =
    typeof patch.dailyQuestionTarget === 'number'
      ? Math.max(100, Math.min(1000, Math.round(patch.dailyQuestionTarget)))
      : undefined;
  const nextTier = patch.selectedTier === 'tier1' || patch.selectedTier === 'tier2' ? patch.selectedTier : undefined;
  const nowMs = Date.now();

  const applyLocal = () => {
    mutateLocalDb((draft) => {
      const existing = draft.students[uid];
      if (existing) {
        draft.students[uid] = {
          ...existing,
          ...(nextTier ? { selectedTier: nextTier } : {}),
          ...(clampedGoal !== undefined ? { dailyQuestionTarget: clampedGoal } : {}),
          updatedAt: nowMs,
        };
      }
    });
  };

  if (uid === ADMIN_PREVIEW_UID) {
    applyLocal();
    return;
  }

  await executeWriteWithLocalFallback({
    tryRemote: async () => {
      const updatePayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (nextTier) updatePayload.selectedTier = nextTier;
      if (clampedGoal !== undefined) updatePayload.dailyQuestionTarget = clampedGoal;
      await updateDoc(doc(db, 'students', uid), updatePayload);
      applyLocal();
    },
    applyLocal,
    op: { entity: 'student', docId: uid },
  });
}

export async function recordAiUsageStat(
  event: AiUsageEvent,
  actor?: { uid?: string; studentName?: string }
): Promise<void> {
  const id = makeId('aiuse');
  const nowMs = Date.now();
  const stat: AiUsageStatDoc = {
    id,
    uid: sanitizeFirestoreRuleId(actor?.uid, 'system'),
    studentName: (actor?.studentName || 'Cohort User').slice(0, 80),
    feature: (event.feature || 'ai_chat').slice(0, 64),
    model: (event.model || 'gemini').slice(0, 80),
    promptTokens: Math.max(0, Math.min(500000, Math.round(event.promptTokens || 0))),
    completionTokens: Math.max(0, Math.min(500000, Math.round(event.completionTokens || 0))),
    totalTokens: Math.max(0, Math.min(1000000, Math.round(event.totalTokens || 0))),
    callsCount: 1,
    createdAtMs: nowMs,
  };

  const applyLocal = (queueSync: boolean) => {
    mutateLocalDb((draft) => {
      if (!draft.aiUsageStats) draft.aiUsageStats = {};
      draft.aiUsageStats[id] = stat;
      if (queueSync) {
        queuePendingSyncOp(draft, { entity: 'aiUsageStat', docId: id });
      }
    });
  };

  if (isFirestoreQuotaExceeded() || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    applyLocal(true);
    return;
  }

  try {
    await raceWithWriteTimeout(
      setDoc(doc(db, 'aiUsageStats', id), {
        ...stat,
        createdAt: serverTimestamp(),
      }),
      5000
    );
    applyLocal(false);
  } catch (err) {
    if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    applyLocal(true);
  }
}

export function subscribeAiUsageStats(onChange: (stats: AiUsageStatDoc[]) => void): Unsubscribe {
  let latestRemote: AiUsageStatDoc[] = [];

  const emit = () => {
    const localList = Object.values(readLocalDb().aiUsageStats ?? {});
    const merged = mergeByIdWithTombstones({
      remoteItems: latestRemote,
      localItems: localList,
      getId: (s) => s.id,
    }).sort((a, b) => b.createdAtMs - a.createdAtMs);
    onChange(merged);
  };

  emit();
  const unsubLocal = subscribeLocalDb(emit);
  const unsubRemote = onSnapshot(
    query(collection(db, 'aiUsageStats'), where('totalTokens', '>=', 0)),
    (snap) => {
      latestRemote = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AiUsageStatDoc, 'id'>),
      }));
      emit();
    },
    () => {
      emit();
    }
  );

  return () => {
    unsubRemote();
    unsubLocal();
  };
}

export function initializeAiUsageTelemetryPersistence(getActor: () => { uid?: string; studentName?: string }): () => void {
  registerAiUsageReporter((event) => {
    void recordAiUsageStat(event, getActor());
  });
  return () => registerAiUsageReporter(null);
}

/**
 * Applies a student account reset locally on the student's browser (including cross-device
 * resets triggered remotely by Admin), purging local fallback DB records, pending sync ops,
 * per-student localStorage keys, in-memory caches, and IndexedDB exam drafts.
 */
export async function applyLocalStudentAccountReset(
  uid: string,
  resetAtMs: number
): Promise<void> {
  const cleanUid = uid.trim();
  if (!cleanUid || cleanUid === ADMIN_PREVIEW_UID) return;
  const epochMs = Number.isFinite(resetAtMs) && resetAtMs > 0 ? Math.round(resetAtMs) : Date.now();

  mutateLocalDb((draft) => {
    purgeStudentFromLocalDbDraft(draft, cleanUid, epochMs);
  });
  await clearStudentBrowserState(cleanUid);
  setAppliedResetEpochMs(cleanUid, epochMs);
}

/**
 * Completely resets a student's account back to 0 — identical to a brand-new account —
 * wiping all Firestore learning collections/subcollections, syllabus tracker state,
 * progress backups, daily reports, session logs, support tickets, local fallback DB,
 * pending sync ops, and browser caches, while strictly preserving login credentials & slot.
 */
export async function adminResetStudentAccount(
  uid: string,
  adminActor: string = 'admin'
): Promise<{
  clearedAttempts: number;
  clearedVault: number;
  clearedSessions: number;
  clearedReports: number;
  clearedDrafts: number;
  remoteVerified: boolean;
}> {
  const cleanUid = uid.trim();
  if (!cleanUid || cleanUid === ADMIN_PREVIEW_UID) {
    throw new DomainValidationError('Invalid student UID for reset.');
  }

  const nowMs = Date.now();
  let clearedAttempts = 0;
  let clearedVault = 0;
  let clearedSessions = 0;
  let clearedReports = 0;
  let clearedDrafts = 0;
  let remoteVerified = false;

  mutateLocalDb((draft) => {
    const counts = purgeStudentFromLocalDbDraft(draft, cleanUid, nowMs);
    clearedAttempts = counts.clearedAttempts;
    clearedVault = counts.clearedVault;
    clearedSessions = counts.clearedSessionLogs;
    clearedReports = counts.clearedPermanentReports;
  });

  await clearStudentBrowserState(cleanUid);
  setAppliedResetEpochMs(cleanUid, nowMs);

  // Clear canonical 4-Level Syllabus Tracker storage for this student
  await repositorySyncService.saveStudentSyllabusProgress(cleanUid, {}).catch(() => {});

  if (!isFirestoreQuotaExceeded() && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
    try {
      const safeQueryDocs = async (q: ReturnType<typeof query>) => {
        try {
          return await getDocs(q);
        } catch (err) {
          if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
          return null;
        }
      };

      const [
        attSnap,
        xpSnap,
        revSnap,
        dsSnap,
        draftsSnap,
        sessionSnap,
        reportsSnap,
        ticketsSnap,
        queriesSnap,
        backupsSnap,
      ] = await Promise.all([
        safeQueryDocs(query(collection(db, 'attempts'), where('uid', '==', cleanUid))),
        safeQueryDocs(query(collection(db, 'xpLedger'), where('uid', '==', cleanUid))),
        safeQueryDocs(query(collection(db, 'students', cleanUid, 'revisionVault'), where('uid', '==', cleanUid))),
        safeQueryDocs(query(collection(db, 'students', cleanUid, 'dailyStats'), where('uid', '==', cleanUid))),
        safeQueryDocs(query(collection(db, 'students', cleanUid, 'testDrafts'), where('uid', '==', cleanUid))),
        safeQueryDocs(query(collection(db, 'sessionLogs'), where('uid', '==', cleanUid))),
        safeQueryDocs(query(collection(db, 'permanentDailyReports'), where('uid', '==', cleanUid))),
        safeQueryDocs(query(collection(db, 'supportTickets'), where('uid', '==', cleanUid))),
        safeQueryDocs(query(collection(db, 'reportedQueries'), where('uid', '==', cleanUid))),
        safeQueryDocs(query(collection(db, 'progressBackups'), where('uid', '==', cleanUid))),
      ]);

      // Also collect all responses subcollection documents under each attempt
      const responseSnaps = await Promise.all(
        (attSnap?.docs ?? []).map((attDoc) =>
          safeQueryDocs(
            query(collection(db, 'attempts', attDoc.id, 'responses'), where('uid', '==', cleanUid))
          )
        )
      );

      const refsByPath = new Map<string, DocumentReference<unknown>>();
      const addSnapRefs = (snap: Awaited<ReturnType<typeof safeQueryDocs>>) => {
        if (!snap) return;
        for (const d of snap.docs) {
          refsByPath.set(d.ref.path, d.ref);
        }
      };

      for (const rSnap of responseSnaps) addSnapRefs(rSnap);
      addSnapRefs(attSnap);
      addSnapRefs(xpSnap);
      addSnapRefs(revSnap);
      addSnapRefs(dsSnap);
      addSnapRefs(draftsSnap);
      addSnapRefs(sessionSnap);
      addSnapRefs(reportsSnap);
      addSnapRefs(ticketsSnap);
      addSnapRefs(queriesSnap);
      addSnapRefs(backupsSnap);

      // Direct lookup for deterministic progressBackups/backup_{uid} doc
      try {
        const directBackupRef = doc(db, 'progressBackups', `backup_${cleanUid}`);
        const directBackupSnap = await getDoc(directBackupRef);
        if (directBackupSnap.exists()) {
          refsByPath.set(directBackupRef.path, directBackupRef);
        }
      } catch (err) {
        if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      }

      clearedAttempts = Math.max(clearedAttempts, attSnap?.size ?? 0);
      clearedVault = Math.max(clearedVault, revSnap?.size ?? 0);
      clearedSessions = Math.max(clearedSessions, sessionSnap?.size ?? 0);
      clearedReports = Math.max(clearedReports, reportsSnap?.size ?? 0);
      clearedDrafts = Math.max(clearedDrafts, draftsSnap?.size ?? 0);

      const refsToDelete = Array.from(refsByPath.values());
      for (let i = 0; i < refsToDelete.length; i += 400) {
        const slice = refsToDelete.slice(i, i + 400);
        const batch = writeBatch(db);
        for (const ref of slice) batch.delete(ref);
        await batch.commit();
      }

      const lbSnap = await getDoc(doc(db, 'leaderboard', cleanUid));
      if (lbSnap.exists()) {
        await updateDoc(doc(db, 'leaderboard', cleanUid), {
          ...buildFreshLeaderboardPatch(),
          updatedAt: serverTimestamp(),
        });
      }

      const stSnap = await getDoc(doc(db, 'students', cleanUid));
      if (stSnap.exists()) {
        await updateDoc(doc(db, 'students', cleanUid), {
          ...buildFreshStudentProfilePatch(nowMs),
          updatedAt: serverTimestamp(),
        });
      }

      remoteVerified = true;
    } catch (err) {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    }
  }

  recordAdminAuditEntry({
    action: 'student_account_reset',
    actor: adminActor,
    targetId: cleanUid,
    summary: `Full 0-state account reset (attempts=${clearedAttempts}, vault=${clearedVault}, sessions=${clearedSessions}, reports=${clearedReports}, drafts=${clearedDrafts}, remoteVerified=${remoteVerified}); login credentials preserved.`,
  });

  return {
    clearedAttempts,
    clearedVault,
    clearedSessions,
    clearedReports,
    clearedDrafts,
    remoteVerified,
  };
}
