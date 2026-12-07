/**
 * Path to CGL — Firestore Real-Time Group Room Mirror & Listener
 *
 * Mirrors live Group Exam room state, participant ready status, and finalized submissions
 * to Firestore under:
 *   /groupRooms/{roomId}
 *   /groupRooms/{roomId}/participants/{participantId}
 *   /groupRooms/{roomId}/submissions/{participantId}
 *
 * Uses `serverTimestamp()` for authoritative start & submission timestamps and `onSnapshot`
 * for real-time lobby sync, simultaneous exam start, and live Top-to-Bottom leaderboard updates.
 * All Firestore operations guard against quota/offline errors cleanly without ever blocking
 * the Express/WebSocket Group Room Hub.
 */
import {
  collection,
  deleteDoc,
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
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { isFirestoreQuotaExceeded, isQuotaExceededError, markFirestoreQuotaExceeded } from '../utils/firestoreQuota';
import { readLocalDb } from '../utils/localFallbackStore';
import { shouldHardDeleteGroupRoom } from '../utils/dataReplacementPolicy';
import type { QuestionDoc, QuestionResponseState, ScoringConfig } from '../types/exam';
import { loadStaticQuestionsForTier } from './questionService';
import { getAllStaticGkQuestionDocs } from '../utils/staticGkBank';
import { normalizeQuestionDoc } from '../utils/questionSchema';
import {
  canJoinGroupRoom,
  canStartGroupRoom,
  evaluateGroupParticipantSubmission,
  generateSecureRoomCode,
  normalizeRoomCode,
  rankGroupResults,
  type GroupParticipantResult,
  type GroupRoomConfig,
  type GroupRoomDoc,
  type GroupRoomParticipant,
} from '../utils/groupTestEngine';
import {
  ALL_FIRESTORE_GROUP_ROOM_STATUSES,
  GROUP_PAPER_SENTINEL_ID,
  isValidFirestoreRuleId,
  sanitizeFirestoreActorId,
  deriveDeterministicGroupRoomId,
  buildGroupPaperQuestionIds,
  buildGroupPaperPayload as buildRawGroupPaperPayload,
  buildGroupRoomPayload as buildRawGroupRoomPayload,
  buildGroupRoomMutableUpdatePayload as buildRawGroupRoomMutableUpdatePayload,
  buildParticipantPayload as buildRawParticipantPayload,
  buildParticipantMutableUpdatePayload as buildRawParticipantMutableUpdatePayload,
  buildSubmissionPayload as buildRawSubmissionPayload,
  upsertFirestoreRecord,
} from '../utils/groupFirestorePayload';

export {
  GROUP_PAPER_SENTINEL_ID,
  isValidFirestoreRuleId,
  sanitizeFirestoreActorId,
  deriveDeterministicGroupRoomId,
  buildGroupPaperQuestionIds,
};

export interface FirestoreGroupRoomSummary {
  roomId: string;
  roomCode: string;
  hostUid: string;
  hostName: string;
  title: string;
  mode: 'live' | 'challenge';
  status: GroupRoomDoc['status'];
  durationMinutes: number;
  questionCount: number;
  positiveMarks: number;
  negativeMarks: number;
  maxParticipants: number;
  createdAtMs: number;
  expiresAtMs: number;
  startedAtMs?: number;
  endsAtMs?: number;
  completedAtMs?: number;
  updatedAtMs: number;
  startedAt?: Timestamp;
}

export interface FirestoreGroupParticipantRecord {
  roomId: string;
  uid: string;
  displayName: string;
  isHost: boolean;
  isGuest: boolean;
  ready: boolean;
  connected: boolean;
  submissionStatus: GroupRoomParticipant['submissionStatus'];
  joinedAtMs: number;
  lastSeenAtMs: number;
  submittedAtMs?: number;
}

export interface FirestoreGroupSubmissionRecord {
  roomId: string;
  uid: string;
  displayName: string;
  isHost: boolean;
  isGuest: boolean;
  score: number;
  maxScore: number;
  accuracy: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  totalTimeSec: number;
  completionStatus: 'submitted' | 'auto_submitted';
  submittedAtMs: number;
}

/**
 * Returns whether the current browser already has an active Firebase Auth user.
 * Avoids calling signInAnonymously() by default so disabled Anonymous Auth in Firebase
 * Console never triggers HTTP 400 console errors for one-time guest participants.
 */
export async function trySignInEphemeralGuestFirebase(): Promise<boolean> {
  return Boolean(auth.currentUser);
}

const GROUP_ROOM_LOCAL_INDEX_PREFIX = 'getcgl_fs_group_rooms_v1_';

export function buildGroupPaperPayload(params: {
  title: string;
  subjectScope?: 'full' | 'quant' | 'reasoning' | 'english' | 'ga';
  durationMinutes: number;
  positiveMarks: number;
  negativeMarks: number;
  questionIds: string[];
  topicTag?: string;
  createdBy: string;
}): Record<string, unknown> {
  return buildRawGroupPaperPayload(params, serverTimestamp());
}

function rememberFirestoreGroupRoomId(uid: string, roomId: string): void {
  if (!uid || !roomId || typeof localStorage === 'undefined') return;
  try {
    const key = `${GROUP_ROOM_LOCAL_INDEX_PREFIX}${uid}`;
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    const existing = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    const next = [roomId, ...existing.filter((id) => id !== roomId)].slice(0, 25);
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

function forgetFirestoreGroupRoomId(uid: string, roomId: string): void {
  if (!uid || !roomId || typeof localStorage === 'undefined') return;
  try {
    const key = `${GROUP_ROOM_LOCAL_INDEX_PREFIX}${uid}`;
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return;
    const next = parsed.filter((id): id is string => typeof id === 'string' && id !== roomId);
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

function getRememberedFirestoreGroupRoomIds(uid: string): string[] {
  if (!uid || typeof localStorage === 'undefined') return [];
  try {
    const key = `${GROUP_ROOM_LOCAL_INDEX_PREFIX}${uid}`;
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string' && isValidFirestoreRuleId(id))
      : [];
  } catch {
    return [];
  }
}

function allGroupRoomsQuery() {
  return query(
    collection(db, 'groupRooms'),
    where('status', 'in', [...ALL_FIRESTORE_GROUP_ROOM_STATUSES])
  );
}

function roomParticipantsQuery(roomId: string) {
  return query(
    collection(db, 'groupRooms', roomId, 'participants'),
    where('roomId', '==', roomId)
  );
}

function roomSubmissionsQuery(roomId: string) {
  return query(
    collection(db, 'groupRooms', roomId, 'submissions'),
    where('roomId', '==', roomId)
  );
}

function buildGroupRoomPayload(room: GroupRoomDoc, isCreate: boolean): Record<string, unknown> {
  return buildRawGroupRoomPayload(room, isCreate, serverTimestamp());
}

function buildGroupRoomMutableUpdatePayload(room: GroupRoomDoc): Record<string, unknown> {
  return buildRawGroupRoomMutableUpdatePayload(room, serverTimestamp());
}

function buildParticipantPayload(
  roomId: string,
  participant: GroupRoomParticipant
): Record<string, unknown> {
  return buildRawParticipantPayload(roomId, participant, serverTimestamp());
}

function buildParticipantMutableUpdatePayload(
  participant: GroupRoomParticipant
): Record<string, unknown> {
  return buildRawParticipantMutableUpdatePayload(participant, serverTimestamp());
}

function buildSubmissionPayload(
  room: GroupRoomDoc,
  result: GroupParticipantResult
): Record<string, unknown> {
  return buildRawSubmissionPayload(room, result, serverTimestamp());
}

/**
 * Mirrors a newly created or updated group room document (and the actor's participant record)
 * into Firestore so all participants can observe live `onSnapshot` transitions.
 */
export async function syncGroupRoomToFirestore(
  room: GroupRoomDoc,
  options?: { isCreate?: boolean; actorUid?: string }
): Promise<boolean> {
  if (isFirestoreQuotaExceeded()) return false;
  const path = `groupRooms/${room.roomId}`;
  const roomRef = doc(db, 'groupRooms', room.roomId);
  try {
    const writeMode = await upsertFirestoreRecord({
      exists: async () => {
        const snap = await getDoc(roomRef);
        return snap.exists();
      },
      create: async () => {
        await setDoc(roomRef, buildGroupRoomPayload(room, true));
      },
      update: async () => {
        await updateDoc(roomRef, buildGroupRoomMutableUpdatePayload(room));
      },
    });
    if (writeMode === 'created' && room.lockedQuestions?.length) {
      const paperPayload = buildGroupPaperPayload({
        title: room.config.title,
        subjectScope: room.config.subjectScope,
        durationMinutes: room.config.durationMinutes,
        positiveMarks: room.config.positiveMarks,
        negativeMarks: room.config.negativeMarks,
        questionIds: room.lockedQuestions.map((q) => q.id),
        topicTag: room.config.microTopicId || room.config.microTopicTitle,
        createdBy: room.hostUid,
      });
      await setDoc(doc(db, 'tests', `group_${room.roomId}`), paperPayload).catch(() => {});
    }
    rememberFirestoreGroupRoomId(room.hostUid, room.roomId);
    if (options?.actorUid) {
      rememberFirestoreGroupRoomId(options.actorUid, room.roomId);
    }
    const actorParticipant = options?.actorUid
      ? room.participants.find((p) => p.uid === options.actorUid)
      : room.participants.find((p) => p.uid === room.hostUid);
    if (actorParticipant) {
      await syncParticipantToFirestore(room.roomId, actorParticipant);
    }
    return true;
  } catch (err) {
    if (isQuotaExceededError(err)) {
      markFirestoreQuotaExceeded(err);
      return false;
    }
    try {
      handleFirestoreError(err, options?.isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
    } catch {
      // Non-fatal mirror failure — Express/WebSocket Group Hub remains authoritative
    }
    return false;
  }
}

export async function syncParticipantToFirestore(
  roomId: string,
  participant: GroupRoomParticipant
): Promise<boolean> {
  if (isFirestoreQuotaExceeded()) return false;
  const safeUid = sanitizeFirestoreActorId(participant.uid, 'participant');
  const path = `groupRooms/${roomId}/participants/${safeUid}`;
  const partRef = doc(db, 'groupRooms', roomId, 'participants', safeUid);
  try {
    await upsertFirestoreRecord({
      exists: async () => {
        const snap = await getDoc(partRef);
        return snap.exists();
      },
      create: async () => {
        await setDoc(partRef, buildParticipantPayload(roomId, { ...participant, uid: safeUid }));
      },
      update: async () => {
        await updateDoc(partRef, buildParticipantMutableUpdatePayload(participant));
      },
    });
    rememberFirestoreGroupRoomId(safeUid, roomId);
    return true;
  } catch (err) {
    if (isQuotaExceededError(err)) {
      markFirestoreQuotaExceeded(err);
      return false;
    }
    try {
      handleFirestoreError(err, OperationType.WRITE, path);
    } catch {
      // Non-fatal mirror failure
    }
    return false;
  }
}

export async function syncGroupSubmissionToFirestore(
  room: GroupRoomDoc,
  result: GroupParticipantResult
): Promise<boolean> {
  if (isFirestoreQuotaExceeded()) return false;
  const safeUid = sanitizeFirestoreActorId(result.uid, 'participant');
  const subPath = `groupRooms/${room.roomId}/submissions/${safeUid}`;
  const subRef = doc(db, 'groupRooms', room.roomId, 'submissions', safeUid);
  try {
    const existingSub = await getDoc(subRef).catch(() => null);
    const fullPayload = buildSubmissionPayload(room, { ...result, uid: safeUid });
    if (existingSub?.exists()) {
      const { submittedAt: _immutableSubmittedAt, roomId: _r, uid: _u, ...mutableFields } = fullPayload;
      await updateDoc(subRef, mutableFields);
    } else {
      await setDoc(subRef, fullPayload);
    }
    const participant = room.participants.find((p) => p.uid === result.uid);
    if (participant) {
      await syncParticipantToFirestore(room.roomId, {
        ...participant,
        submissionStatus: 'submitted',
        submittedAtMs: result.submittedAtMs,
      });
    }
    if (room.status === 'completed') {
      await syncGroupRoomToFirestore(room, { isCreate: false, actorUid: result.uid });
    }
    return true;
  } catch (err) {
    if (isQuotaExceededError(err)) {
      markFirestoreQuotaExceeded(err);
      return false;
    }
    try {
      handleFirestoreError(err, OperationType.WRITE, subPath);
    } catch {
      // Non-fatal mirror failure
    }
    return false;
  }
}

/**
 * Merges live Firestore snapshot updates (room status, participant ready badges, and submissions)
 * onto the canonical in-memory `GroupRoomDoc` without losing `lockedQuestions`.
 */
export function mergeFirestoreRoomSnapshot(
  baseRoom: GroupRoomDoc,
  patch: {
    summary?: Partial<FirestoreGroupRoomSummary> | null;
    participants?: FirestoreGroupParticipantRecord[] | null;
    submissions?: FirestoreGroupSubmissionRecord[] | null;
  }
): GroupRoomDoc {
  let next: GroupRoomDoc = { ...baseRoom };

  if (patch.summary && typeof patch.summary.updatedAtMs === 'number' && patch.summary.updatedAtMs >= baseRoom.updatedAtMs) {
    const s = patch.summary;
    const summaryUpdatedAtMs = patch.summary.updatedAtMs;
    next = {
      ...next,
      status: s.status ?? next.status,
      startedAtMs: typeof s.startedAtMs === 'number' ? s.startedAtMs : next.startedAtMs,
      endsAtMs: typeof s.endsAtMs === 'number' ? s.endsAtMs : next.endsAtMs,
      completedAtMs: typeof s.completedAtMs === 'number' ? s.completedAtMs : next.completedAtMs,
      updatedAtMs: summaryUpdatedAtMs,
    };
  }

  if (patch.participants && patch.participants.length > 0) {
    const map = new Map<string, GroupRoomParticipant>(
      next.participants.map((p) => [p.uid, { ...p }])
    );
    for (const fp of patch.participants) {
      const existing = map.get(fp.uid);
      if (!existing || fp.lastSeenAtMs >= existing.lastSeenAtMs) {
        map.set(fp.uid, {
          uid: fp.uid,
          displayName: fp.displayName,
          isHost: fp.isHost,
          isGuest: fp.isGuest,
          ready: fp.ready,
          connected: fp.connected,
          joinedAtMs: fp.joinedAtMs,
          lastSeenAtMs: fp.lastSeenAtMs,
          submittedAtMs: fp.submittedAtMs,
          submissionStatus: fp.submissionStatus,
        });
      }
    }
    next = {
      ...next,
      participants: Array.from(map.values()).sort((a, b) => a.joinedAtMs - b.joinedAtMs),
    };
  }

  if (patch.submissions && patch.submissions.length > 0) {
    const resultsMap: Record<string, GroupParticipantResult> = { ...next.results };
    for (const fsSub of patch.submissions) {
      const existing = resultsMap[fsSub.uid];
      if (!existing) {
        resultsMap[fsSub.uid] = {
          uid: fsSub.uid,
          displayName: fsSub.displayName,
          isGuest: fsSub.isGuest,
          rank: 1,
          tied: false,
          score: fsSub.score,
          maxScore: fsSub.maxScore,
          accuracy: fsSub.accuracy,
          correctCount: fsSub.correctCount,
          wrongCount: fsSub.wrongCount,
          skippedCount: fsSub.skippedCount,
          totalTimeSec: fsSub.totalTimeSec,
          completionStatus: fsSub.completionStatus,
          sectionStats: {
            quant: { correct: 0, wrong: 0, skipped: 0, timeSec: 0 },
            reasoning: { correct: 0, wrong: 0, skipped: 0, timeSec: 0 },
            english: { correct: 0, wrong: 0, skipped: 0, timeSec: 0 },
            ga: { correct: 0, wrong: 0, skipped: 0, timeSec: 0 },
          },
          topicBreakdown: {},
          submittedAtMs: fsSub.submittedAtMs,
        };
      }
    }
    const ranked = rankGroupResults(resultsMap);
    next = {
      ...next,
      results: Object.fromEntries(ranked.map((r) => [r.uid, r])),
    };
  }

  return next;
}

/**
 * Subscribes via Firestore `onSnapshot` to `/groupRooms/{roomId}`, its `participants`,
 * and its `submissions` subcollections for redundant real-time sync alongside WebSockets.
 */
export function subscribeGroupRoomFirestore(
  roomId: string,
  callbacks: {
    onSummary?: (summary: FirestoreGroupRoomSummary) => void;
    onParticipants?: (participants: FirestoreGroupParticipantRecord[]) => void;
    onSubmissions?: (submissions: FirestoreGroupSubmissionRecord[]) => void;
  }
): () => void {
  if (isFirestoreQuotaExceeded() || !roomId) {
    return () => {};
  }

  const unsubs: Array<() => void> = [];

  try {
    unsubs.push(
      onSnapshot(
        doc(db, 'groupRooms', roomId),
        (snap) => {
          if (snap.exists()) {
            callbacks.onSummary?.(snap.data() as FirestoreGroupRoomSummary);
          }
        },
        (err) => {
          if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
        }
      )
    );

    unsubs.push(
      onSnapshot(
        roomParticipantsQuery(roomId),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as FirestoreGroupParticipantRecord);
          callbacks.onParticipants?.(list);
        },
        (err) => {
          if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
        }
      )
    );

    unsubs.push(
      onSnapshot(
        roomSubmissionsQuery(roomId),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as FirestoreGroupSubmissionRecord);
          callbacks.onSubmissions?.(list);
        },
        (err) => {
          if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
        }
      )
    );
  } catch {
    // Graceful fallback if Firestore client cannot subscribe
  }

  return () => {
    for (const u of unsubs) {
      try {
        u();
      } catch {
        // ignore
      }
    }
  };
}

/**
 * Physically deletes a temporary/cancelled/expired Group Exam room and its participants subcollection
 * from Firestore ONLY IF it has zero finalized submissions (preserving completed group exam results).
 */
export async function hardDeleteGroupRoomFromFirestore(
  roomId: string
): Promise<{ deleted: boolean; preservedBecauseResultsExist?: boolean; error?: string }> {
  if (!roomId || isFirestoreQuotaExceeded()) {
    return { deleted: false, error: 'Firestore unavailable or invalid roomId.' };
  }
  try {
    // Safety guard: check submissions subcollection first — NEVER destroy finalized group exam results!
    const subsSnap = await getDocs(roomSubmissionsQuery(roomId));
    if (!subsSnap.empty) {
      return { deleted: false, preservedBecauseResultsExist: true };
    }

    const partsSnap = await getDocs(roomParticipantsQuery(roomId));
    const batch = writeBatch(db);
    for (const pDoc of partsSnap.docs) {
      batch.delete(pDoc.ref);
    }
    batch.delete(doc(db, 'groupRooms', roomId));
    await batch.commit();
    return { deleted: true };
  } catch (err) {
    if (isQuotaExceededError(err)) {
      markFirestoreQuotaExceeded(err);
    }
    try {
      // Fallback single-doc delete if subcollection was empty/inaccessible
      await deleteDoc(doc(db, 'groupRooms', roomId));
      return { deleted: true };
    } catch (innerErr) {
      return {
        deleted: false,
        error: innerErr instanceof Error ? innerErr.message : 'Failed to hard-delete Firestore group room.',
      };
    }
  }
}

/**
 * Scans Firestore `/groupRooms` and physically removes expired or cancelled temporary rooms
 * that have zero finalized submissions, while strictly preserving all completed rooms & results.
 */
export async function purgeExpiredGroupRoomsFromFirestore(
  nowMs = Date.now()
): Promise<{
  verifiedRemote: boolean;
  purgedRoomIds: string[];
  preservedCount: number;
  error?: string;
}> {
  if (isFirestoreQuotaExceeded()) {
    return {
      verifiedRemote: false,
      purgedRoomIds: [],
      preservedCount: 0,
      error: 'Firestore quota active; remote group room cleanup skipped.',
    };
  }
  try {
    const roomsSnap = await getDocs(allGroupRoomsQuery());
    const purgedRoomIds: string[] = [];
    let preservedCount = 0;

    for (const roomDoc of roomsSnap.docs) {
      const data = roomDoc.data() as FirestoreGroupRoomSummary;
      const subsSnap = await getDocs(roomSubmissionsQuery(roomDoc.id));
      const canDelete = shouldHardDeleteGroupRoom(
        {
          status: data.status,
          expiresAtMs: data.expiresAtMs,
          results: {},
          submissionCount: subsSnap.size,
        },
        nowMs
      );
      if (!canDelete) {
        preservedCount += 1;
        continue;
      }
      const res = await hardDeleteGroupRoomFromFirestore(roomDoc.id);
      if (res.deleted) {
        purgedRoomIds.push(roomDoc.id);
      } else {
        preservedCount += 1;
      }
    }

    return {
      verifiedRemote: true,
      purgedRoomIds,
      preservedCount,
    };
  } catch (err) {
    if (isQuotaExceededError(err)) {
      markFirestoreQuotaExceeded(err);
    }
    return {
      verifiedRemote: false,
      purgedRoomIds: [],
      preservedCount: 0,
      error: err instanceof Error ? err.message : 'Failed to purge expired group rooms from Firestore.',
    };
  }
}

/**
 * Loads all mirrored Group Exam rooms from Firestore `/groupRooms` (including participants
 * and submissions subcollections) so Admin Group Exam History remains complete even when the
 * gateway restarts or runs without persistent disk.
 */
export async function listAllGroupRoomsFromFirestore(): Promise<GroupRoomDoc[]> {
  if (isFirestoreQuotaExceeded()) return [];
  try {
    const roomsSnap = await getDocs(allGroupRoomsQuery());
    const rooms = await Promise.all(
      roomsSnap.docs.map(async (roomDoc) => {
        const summary = roomDoc.data() as FirestoreGroupRoomSummary;
        const [partsSnap, subsSnap] = await Promise.all([
          getDocs(roomParticipantsQuery(roomDoc.id)).catch(() => null),
          getDocs(roomSubmissionsQuery(roomDoc.id)).catch(() => null),
        ]);
        const participants: GroupRoomParticipant[] = (partsSnap?.docs ?? [])
          .map((d) => {
            const p = d.data() as FirestoreGroupParticipantRecord;
            return {
              uid: p.uid || d.id,
              displayName: p.displayName || 'Participant',
              isHost: Boolean(p.isHost),
              isGuest: Boolean(p.isGuest),
              ready: Boolean(p.ready),
              connected: Boolean(p.connected),
              joinedAtMs: Number(p.joinedAtMs || summary.createdAtMs || 0),
              lastSeenAtMs: Number(p.lastSeenAtMs || summary.updatedAtMs || 0),
              submittedAtMs: typeof p.submittedAtMs === 'number' ? p.submittedAtMs : undefined,
              submissionStatus: p.submissionStatus || 'pending',
            };
          })
          .sort((a, b) => a.joinedAtMs - b.joinedAtMs);

        const rawResults: Record<string, GroupParticipantResult> = {};
        for (const sDoc of subsSnap?.docs ?? []) {
          const s = sDoc.data() as FirestoreGroupSubmissionRecord;
          const uid = s.uid || sDoc.id;
          rawResults[uid] = {
            uid,
            displayName: s.displayName || 'Participant',
            isGuest: Boolean(s.isGuest),
            rank: 1,
            tied: false,
            score: Number(s.score || 0),
            maxScore: Number(s.maxScore || 0),
            accuracy: Number(s.accuracy || 0),
            correctCount: Number(s.correctCount || 0),
            wrongCount: Number(s.wrongCount || 0),
            skippedCount: Number(s.skippedCount || 0),
            totalTimeSec: Number(s.totalTimeSec || 0),
            completionStatus: s.completionStatus === 'auto_submitted' ? 'auto_submitted' : 'submitted',
            sectionStats: {
              quant: { correct: 0, wrong: 0, skipped: 0, timeSec: 0 },
              reasoning: { correct: 0, wrong: 0, skipped: 0, timeSec: 0 },
              english: { correct: 0, wrong: 0, skipped: 0, timeSec: 0 },
              ga: { correct: 0, wrong: 0, skipped: 0, timeSec: 0 },
            },
            topicBreakdown: {},
            submittedAtMs: Number(s.submittedAtMs || summary.updatedAtMs || 0),
          };
        }
        const rankedResults = Object.fromEntries(rankGroupResults(rawResults).map((r) => [r.uid, r]));

        const room: GroupRoomDoc = {
          schemaVersion: 1,
          roomId: summary.roomId || roomDoc.id,
          roomCode: summary.roomCode || roomDoc.id.slice(-8).toUpperCase(),
          hostUid: summary.hostUid || '',
          hostName: summary.hostName || 'Host',
          status: summary.status || 'waiting',
          config: {
            title: summary.title || 'Group Mock Room',
            mode: summary.mode === 'challenge' ? 'challenge' : 'live',
            scope: 'full',
            subjectScope: 'full',
            questionIds: [],
            questionCount: Number(summary.questionCount || 0),
            durationMinutes: Number(summary.durationMinutes || 15),
            positiveMarks: Number(summary.positiveMarks || 2),
            negativeMarks: Number(summary.negativeMarks || 0.5),
            maxParticipants: Number(summary.maxParticipants || 5),
            revealExplanationsAfterCompletion: true,
          },
          lockedQuestions: [],
          participants,
          createdAtMs: Number(summary.createdAtMs || 0),
          expiresAtMs: Number(summary.expiresAtMs || 0),
          startedAtMs: typeof summary.startedAtMs === 'number' ? summary.startedAtMs : undefined,
          endsAtMs: typeof summary.endsAtMs === 'number' ? summary.endsAtMs : undefined,
          completedAtMs: typeof summary.completedAtMs === 'number' ? summary.completedAtMs : undefined,
          results: rankedResults,
          updatedAtMs: Number(summary.updatedAtMs || summary.createdAtMs || 0),
        };
        return room;
      })
    );
    return rooms.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (err) {
    if (isQuotaExceededError(err)) {
      markFirestoreQuotaExceeded(err);
    }
    return [];
  }
}

interface StoredGroupPaperDoc {
  title?: string;
  subjectScope?: 'full' | 'quant' | 'reasoning' | 'english' | 'ga';
  durationMinutes?: number;
  positiveMarks?: number;
  negativeMarks?: number;
  questionIds?: string[];
  topicTag?: string;
}

async function resolveLockedQuestionsByIds(
  questionIds: string[],
  localPool: QuestionDoc[] = []
): Promise<QuestionDoc[]> {
  const realIds = questionIds.filter((id) => id && id !== GROUP_PAPER_SENTINEL_ID);
  if (!realIds.length) return [];
  const byId = new Map<string, QuestionDoc>();
  for (const q of localPool) byId.set(q.id, q);

  try {
    const localDb = readLocalDb();
    for (const q of Object.values(localDb.questions || {})) {
      if (!byId.has(q.id)) byId.set(q.id, q);
    }
    for (const q of Object.values(localDb.dynamicQuestions || {})) {
      if (!byId.has(q.id)) byId.set(q.id, q);
    }
  } catch {
    // ignore localDb read errors
  }

  const missingAfterLocal = realIds.filter((id) => !byId.has(id));
  if (missingAfterLocal.length > 0) {
    const [t1, t2] = await Promise.all([
      loadStaticQuestionsForTier('tier1', 'all').catch(() => [] as QuestionDoc[]),
      loadStaticQuestionsForTier('tier2', 'all').catch(() => [] as QuestionDoc[]),
    ]);
    for (const q of [...t1, ...t2, ...getAllStaticGkQuestionDocs()]) {
      if (!byId.has(q.id)) byId.set(q.id, q);
    }
  }

  const stillMissing = realIds.filter((id) => !byId.has(id));
  if (stillMissing.length > 0 && !isFirestoreQuotaExceeded()) {
    await Promise.all(
      stillMissing.map(async (qId) => {
        try {
          const qSnap = await getDoc(doc(db, 'questions', qId));
          if (qSnap.exists()) {
            const norm = normalizeQuestionDoc(qSnap.data() as Record<string, unknown>, qSnap.id);
            if (norm) {
              byId.set(qId, norm);
              return;
            }
          }
          const dSnap = await getDoc(doc(db, 'dynamicQuestions', qId));
          if (dSnap.exists()) {
            const norm = normalizeQuestionDoc(dSnap.data() as Record<string, unknown>, dSnap.id);
            if (norm) byId.set(qId, norm);
          }
        } catch {
          // ignore individual lookup errors
        }
      })
    );
  }

  return realIds
    .map((id) => byId.get(id))
    .filter((q): q is QuestionDoc => Boolean(q));
}

async function hydrateFirestoreGroupRoomDoc(
  roomId: string,
  summary: FirestoreGroupRoomSummary,
  localPool: QuestionDoc[] = []
): Promise<GroupRoomDoc> {
  const [partsSnap, subsSnap, paperSnap] = await Promise.all([
    getDocs(roomParticipantsQuery(roomId)).catch(() => null),
    getDocs(roomSubmissionsQuery(roomId)).catch(() => null),
    getDoc(doc(db, 'tests', `group_${roomId}`)).catch(() => null),
  ]);

  const participants: GroupRoomParticipant[] = (partsSnap?.docs ?? [])
    .map((d) => {
      const p = d.data() as FirestoreGroupParticipantRecord;
      return {
        uid: p.uid || d.id,
        displayName: p.displayName || 'Participant',
        isHost: Boolean(p.isHost),
        isGuest: Boolean(p.isGuest),
        ready: Boolean(p.ready),
        connected: Boolean(p.connected),
        joinedAtMs: Number(p.joinedAtMs || summary.createdAtMs || 0),
        lastSeenAtMs: Number(p.lastSeenAtMs || summary.updatedAtMs || 0),
        submittedAtMs: typeof p.submittedAtMs === 'number' ? p.submittedAtMs : undefined,
        submissionStatus: p.submissionStatus || 'joined',
      };
    })
    .sort((a, b) => a.joinedAtMs - b.joinedAtMs);

  const rawResults: Record<string, GroupParticipantResult> = {};
  for (const sDoc of subsSnap?.docs ?? []) {
    const s = sDoc.data() as FirestoreGroupSubmissionRecord;
    const uid = s.uid || sDoc.id;
    rawResults[uid] = {
      uid,
      displayName: s.displayName || 'Participant',
      isGuest: Boolean(s.isGuest),
      rank: 1,
      tied: false,
      score: Number(s.score || 0),
      maxScore: Number(s.maxScore || 0),
      accuracy: Number(s.accuracy || 0),
      correctCount: Number(s.correctCount || 0),
      wrongCount: Number(s.wrongCount || 0),
      skippedCount: Number(s.skippedCount || 0),
      totalTimeSec: Number(s.totalTimeSec || 0),
      completionStatus: s.completionStatus === 'auto_submitted' ? 'auto_submitted' : 'submitted',
      sectionStats: {
        quant: { correct: 0, wrong: 0, skipped: 0, timeSec: 0 },
        reasoning: { correct: 0, wrong: 0, skipped: 0, timeSec: 0 },
        english: { correct: 0, wrong: 0, skipped: 0, timeSec: 0 },
        ga: { correct: 0, wrong: 0, skipped: 0, timeSec: 0 },
      },
      topicBreakdown: {},
      submittedAtMs: Number(s.submittedAtMs || summary.updatedAtMs || 0),
    };
  }
  const rankedResults = Object.fromEntries(rankGroupResults(rawResults).map((r) => [r.uid, r]));

  const paper = paperSnap?.exists() ? (paperSnap.data() as StoredGroupPaperDoc) : null;
  const questionIds = Array.isArray(paper?.questionIds) ? paper.questionIds : [];
  const lockedQuestions = await resolveLockedQuestionsByIds(questionIds, localPool);

  return {
    schemaVersion: 1,
    roomId: summary.roomId || roomId,
    roomCode: summary.roomCode || roomId.slice(-8).toUpperCase(),
    hostUid: summary.hostUid || '',
    hostName: summary.hostName || 'Host',
    status: summary.status || 'waiting',
    config: {
      title: summary.title || paper?.title || 'Group Mock Room',
      mode: summary.mode === 'challenge' ? 'challenge' : 'live',
      scope: paper?.topicTag ? 'micro_topic' : paper?.subjectScope && paper.subjectScope !== 'full' ? 'sectional' : 'full',
      subjectScope: paper?.subjectScope ?? 'full',
      microTopicId: paper?.topicTag,
      questionIds,
      questionCount: Number(summary.questionCount || lockedQuestions.length || questionIds.length),
      durationMinutes: Number(summary.durationMinutes || paper?.durationMinutes || 15),
      positiveMarks: Number(summary.positiveMarks ?? paper?.positiveMarks ?? 2),
      negativeMarks: Number(summary.negativeMarks ?? paper?.negativeMarks ?? 0.5),
      maxParticipants: Number(summary.maxParticipants || 5),
      revealExplanationsAfterCompletion: true,
    },
    lockedQuestions,
    participants,
    createdAtMs: Number(summary.createdAtMs || 0),
    expiresAtMs: Number(summary.expiresAtMs || 0),
    startedAtMs: typeof summary.startedAtMs === 'number' ? summary.startedAtMs : undefined,
    endsAtMs: typeof summary.endsAtMs === 'number' ? summary.endsAtMs : undefined,
    completedAtMs: typeof summary.completedAtMs === 'number' ? summary.completedAtMs : undefined,
    results: rankedResults,
    updatedAtMs: Number(summary.updatedAtMs || summary.createdAtMs || 0),
  };
}

/**
 * Firestore Fallback: Creates a private Group Room directly in Firestore (`/groupRooms/{roomId}` +
 * `/tests/group_{roomId}`) using schemas permitted by existing Firestore Security Rules when the
 * Express `/api/groups` gateway is unavailable or blocked behind a static/proxy host.
 */
export async function createGroupRoomInFirestore(params: {
  hostUid: string;
  hostName: string;
  config: GroupRoomConfig;
  lockedQuestions: QuestionDoc[];
  expiryMinutes?: number;
}): Promise<{ ok: boolean; room?: GroupRoomDoc; error?: string }> {
  if (isFirestoreQuotaExceeded()) {
    return { ok: false, error: 'Firestore quota exceeded. Please try again shortly.' };
  }
  if (!params.lockedQuestions || params.lockedQuestions.length === 0) {
    return { ok: false, error: 'Cannot create a group test with zero questions.' };
  }

  const now = Date.now();
  const safeHostUid = sanitizeFirestoreActorId(params.hostUid, 'group_host');
  let roomCode = generateSecureRoomCode(8);
  let roomId = `grp_${normalizeRoomCode(roomCode).replace(/-/g, '')}`;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const existing = await getDoc(doc(db, 'groupRooms', roomId)).catch(() => null);
    if (!existing?.exists()) break;
    roomCode = generateSecureRoomCode(8);
    roomId = `grp_${normalizeRoomCode(roomCode).replace(/-/g, '')}`;
  }

  const expiryMs = Math.max(15, Math.min(7 * 24 * 60, params.expiryMinutes ?? 180)) * 60 * 1000;
  const expiresAtMs =
    params.config.mode === 'challenge' && params.config.challengeDeadlineAtMs
      ? params.config.challengeDeadlineAtMs
      : now + expiryMs;

  const trimmedQuestions = params.lockedQuestions.slice(0, 150);
  const questionIds = trimmedQuestions.map((q) => q.id);
  const safeTitle = (params.config.title || 'Friends Group Mock').trim();
  const normalizedTitle = (safeTitle.length >= 2 ? safeTitle : `${safeTitle} Mock`).slice(0, 120);

  const room: GroupRoomDoc = {
    schemaVersion: 1,
    roomId,
    roomCode,
    hostUid: safeHostUid,
    hostName: (params.hostName || 'Host').trim().slice(0, 80) || 'Host',
    status: 'waiting',
    config: {
      ...params.config,
      title: normalizedTitle,
      questionIds,
      questionCount: questionIds.length,
      durationMinutes: Math.max(1, Math.min(240, Math.round(Number(params.config.durationMinutes) || 10))),
      maxParticipants: Math.max(2, Math.min(20, Math.round(Number(params.config.maxParticipants) || 5))),
    },
    lockedQuestions: trimmedQuestions,
    participants: [
      {
        uid: safeHostUid,
        displayName: (params.hostName || 'Host').trim().slice(0, 80) || 'Host',
        isHost: true,
        isGuest: false,
        ready: false,
        connected: true,
        joinedAtMs: now,
        lastSeenAtMs: now,
        submissionStatus: 'joined',
      },
    ],
    createdAtMs: now,
    expiresAtMs,
    results: {},
    updatedAtMs: now,
  };

  let writeStep = `groupRooms/${roomId}`;
  try {
    await setDoc(doc(db, 'groupRooms', roomId), buildGroupRoomPayload(room, true));
    writeStep = `groupRooms/${roomId}/participants/${safeHostUid}`;
    await setDoc(
      doc(db, 'groupRooms', roomId, 'participants', safeHostUid),
      buildParticipantPayload(roomId, room.participants[0])
    );

    const paperPayload = buildGroupPaperPayload({
      title: normalizedTitle,
      subjectScope: room.config.subjectScope,
      durationMinutes: room.config.durationMinutes,
      positiveMarks: room.config.positiveMarks,
      negativeMarks: room.config.negativeMarks,
      questionIds,
      topicTag: room.config.microTopicId || room.config.microTopicTitle,
      createdBy: safeHostUid,
    });
    try {
      await setDoc(doc(db, 'tests', `group_${roomId}`), paperPayload);
    } catch (paperErr) {
      if (isQuotaExceededError(paperErr)) {
        markFirestoreQuotaExceeded(paperErr);
      } else {
        try {
          handleFirestoreError(paperErr, OperationType.CREATE, `tests/group_${roomId}`);
        } catch {
          // Non-fatal if tests/group_{roomId} is blocked; room & participants are already persisted
        }
      }
    }

    rememberFirestoreGroupRoomId(safeHostUid, roomId);
    return { ok: true, room };
  } catch (err) {
    if (isQuotaExceededError(err)) {
      markFirestoreQuotaExceeded(err);
    } else {
      try {
        handleFirestoreError(err, OperationType.CREATE, writeStep);
      } catch {
        // Logged structured FirestoreErrorInfo above
      }
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to create group room in Firestore.',
    };
  }
}

export async function fetchGroupRoomFromFirestore(
  roomId: string,
  localPool: QuestionDoc[] = []
): Promise<{ ok: boolean; room?: GroupRoomDoc; error?: string }> {
  if (!roomId || isFirestoreQuotaExceeded()) {
    return { ok: false, error: 'Room unavailable.' };
  }
  try {
    const snap = await getDoc(doc(db, 'groupRooms', roomId));
    if (!snap.exists()) {
      return { ok: false, error: 'Group room not found.' };
    }
    const room = await hydrateFirestoreGroupRoomDoc(
      roomId,
      snap.data() as FirestoreGroupRoomSummary,
      localPool
    );
    return { ok: true, room };
  } catch (err) {
    if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to load room.' };
  }
}

export async function listMyGroupRoomsFromFirestore(
  uid: string,
  localPool: QuestionDoc[] = []
): Promise<GroupRoomDoc[]> {
  if (!uid || isFirestoreQuotaExceeded()) return [];
  const safeUid = sanitizeFirestoreActorId(uid, uid);
  const byRoomId = new Map<string, FirestoreGroupRoomSummary>();

  const [listSnap, rememberedSnaps] = await Promise.all([
    getDocs(
      query(
        collection(db, 'groupRooms'),
        where('status', 'in', ['waiting', 'ready', 'running', 'started', 'completed'])
      )
    ).catch((err) => {
      if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
      return null;
    }),
    Promise.all(
      getRememberedFirestoreGroupRoomIds(safeUid).map(async (rId) => {
        try {
          const snap = await getDoc(doc(db, 'groupRooms', rId));
          if (!snap.exists()) {
            forgetFirestoreGroupRoomId(safeUid, rId);
            return null;
          }
          return { id: snap.id, data: snap.data() as FirestoreGroupRoomSummary };
        } catch {
          return null;
        }
      })
    ),
  ]);

  for (const d of listSnap?.docs ?? []) {
    byRoomId.set(d.id, d.data() as FirestoreGroupRoomSummary);
  }
  for (const item of rememberedSnaps) {
    if (item && !byRoomId.has(item.id)) {
      byRoomId.set(item.id, item.data);
    }
  }

  const hydrated = await Promise.all(
    Array.from(byRoomId.entries()).map(([rId, summary]) =>
      hydrateFirestoreGroupRoomDoc(rId, summary, localPool)
    )
  );
  return hydrated
    .filter((r) => r.hostUid === safeUid || r.hostUid === uid || r.participants.some((p) => p.uid === safeUid || p.uid === uid))
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export async function joinGroupRoomByCodeInFirestore(params: {
  roomCode: string;
  actorUid: string;
  displayName: string;
  isGuest?: boolean;
  localPool?: QuestionDoc[];
}): Promise<{ ok: boolean; room?: GroupRoomDoc; error?: string }> {
  if (isFirestoreQuotaExceeded()) {
    return { ok: false, error: 'Firestore quota exceeded.' };
  }
  const cleanCode = normalizeRoomCode(params.roomCode);
  if (!cleanCode) {
    return { ok: false, error: 'Enter a valid room code.' };
  }
  const safeActorUid = sanitizeFirestoreActorId(
    params.actorUid,
    params.isGuest ? `guest_${Date.now().toString(36)}` : 'participant'
  );
  try {
    let matchedId: string | null = null;
    let matchedSummary: FirestoreGroupRoomSummary | null = null;

    // Primary path: direct `allow get` lookup by deterministic `grp_<CODE>` roomId
    const directRoomId = `grp_${cleanCode.replace(/-/g, '')}`;
    if (isValidFirestoreRuleId(directRoomId)) {
      const directSnap = await getDoc(doc(db, 'groupRooms', directRoomId)).catch(() => null);
      if (directSnap?.exists()) {
        matchedId = directSnap.id;
        matchedSummary = directSnap.data() as FirestoreGroupRoomSummary;
      }
    }

    // Secondary path: list query fallback if rules allow `list` on groupRooms
    if (!matchedSummary) {
      const snap = await getDocs(
        query(
          collection(db, 'groupRooms'),
          where('status', 'in', ['waiting', 'ready', 'running', 'started'])
        )
      ).catch((err) => {
        if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
        return null;
      });
      const matchedDoc = snap?.docs.find(
        (d) => normalizeRoomCode(String((d.data() as FirestoreGroupRoomSummary).roomCode || '')) === cleanCode
      );
      if (matchedDoc) {
        matchedId = matchedDoc.id;
        matchedSummary = matchedDoc.data() as FirestoreGroupRoomSummary;
      }
    }

    if (!matchedId || !matchedSummary) {
      return { ok: false, error: 'Invalid or expired Group Room Code.' };
    }

    const room = await hydrateFirestoreGroupRoomDoc(
      matchedId,
      matchedSummary,
      params.localPool
    );
    const gate = canJoinGroupRoom(room, safeActorUid, Date.now());
    if (!gate.allowed) {
      return { ok: false, error: gate.reason || 'Unable to join room.' };
    }
    const now = Date.now();
    const existing = room.participants.find((p) => p.uid === safeActorUid);
    const participant: GroupRoomParticipant = existing
      ? { ...existing, connected: true, lastSeenAtMs: now }
      : {
          uid: safeActorUid,
          displayName: (params.displayName || 'Participant').trim().slice(0, 80) || 'Participant',
          isHost: room.hostUid === safeActorUid,
          isGuest: Boolean(params.isGuest),
          ready: false,
          connected: true,
          joinedAtMs: now,
          lastSeenAtMs: now,
          submissionStatus: 'joined',
        };
    const synced = await syncParticipantToFirestore(room.roomId, participant);
    if (!synced) {
      return { ok: false, error: 'Unable to register participant in this group room.' };
    }
    rememberFirestoreGroupRoomId(safeActorUid, room.roomId);
    const updatedParticipants = existing
      ? room.participants.map((p) => (p.uid === safeActorUid ? participant : p))
      : [...room.participants, participant];
    return {
      ok: true,
      room: {
        ...room,
        participants: updatedParticipants,
        updatedAtMs: now,
      },
    };
  } catch (err) {
    if (isQuotaExceededError(err)) markFirestoreQuotaExceeded(err);
    return { ok: false, error: err instanceof Error ? err.message : 'Unable to join room.' };
  }
}

export async function setGroupReadyInFirestore(params: {
  room: GroupRoomDoc;
  uid: string;
  ready: boolean;
}): Promise<{ ok: boolean; room?: GroupRoomDoc; error?: string }> {
  const safeUid = sanitizeFirestoreActorId(params.uid, params.uid);
  const me = params.room.participants.find((p) => p.uid === params.uid || p.uid === safeUid);
  if (!me) {
    return { ok: false, error: 'You are not a participant in this room.' };
  }
  const now = Date.now();
  const updatedMe: GroupRoomParticipant = {
    ...me,
    ready: params.ready,
    connected: true,
    lastSeenAtMs: now,
    submissionStatus: 'joined',
  };
  const ok = await syncParticipantToFirestore(params.room.roomId, updatedMe);
  if (!ok) {
    return { ok: false, error: 'Failed to update ready state.' };
  }
  return {
    ok: true,
    room: {
      ...params.room,
      participants: params.room.participants.map((p) =>
        p.uid === me.uid ? updatedMe : p
      ),
      updatedAtMs: now,
    },
  };
}

export async function startGroupRoomInFirestore(params: {
  room: GroupRoomDoc;
  actorUid: string;
}): Promise<{ ok: boolean; room?: GroupRoomDoc; error?: string }> {
  const safeActorUid = sanitizeFirestoreActorId(params.actorUid, params.actorUid);
  if (params.room.hostUid !== params.actorUid && params.room.hostUid !== safeActorUid) {
    return { ok: false, error: 'Only the room host can start the live group test.' };
  }
  const gate = canStartGroupRoom(params.room);
  if (!gate.canStart) {
    return { ok: false, error: gate.reason || 'Waiting for all participants to mark Ready.' };
  }
  const now = Date.now();
  const endsAtMs = now + Math.max(1, params.room.config.durationMinutes) * 60 * 1000;
  const startedRoom: GroupRoomDoc = {
    ...params.room,
    status: 'running',
    startedAtMs: now,
    endsAtMs,
    updatedAtMs: now,
  };
  const ok = await syncGroupRoomToFirestore(startedRoom, { isCreate: false, actorUid: params.actorUid });
  if (!ok) {
    return { ok: false, error: 'Failed to start group room.' };
  }
  return { ok: true, room: startedRoom };
}

export async function submitGroupAttemptInFirestore(params: {
  room: GroupRoomDoc;
  uid: string;
  displayName: string;
  isGuest?: boolean;
  responses: Record<string, QuestionResponseState>;
  totalTimeSec: number;
  scoringConfig: ScoringConfig;
  autoSubmitted?: boolean;
}): Promise<{ ok: boolean; room?: GroupRoomDoc; error?: string }> {
  const now = Date.now();
  const { result } = evaluateGroupParticipantSubmission({
    room: params.room,
    uid: params.uid,
    displayName: params.displayName,
    isGuest: params.isGuest,
    responses: params.responses,
    totalTimeSec: params.totalTimeSec,
    scoringConfig: params.scoringConfig,
    autoSubmitted: params.autoSubmitted,
    nowMs: now,
  });

  const nextResultsMap: Record<string, GroupParticipantResult> = {
    ...params.room.results,
    [params.uid]: result,
  };
  const ranked = Object.fromEntries(rankGroupResults(nextResultsMap).map((r) => [r.uid, r]));
  const nextParticipants = params.room.participants.map((p) =>
    p.uid === params.uid
      ? { ...p, submissionStatus: 'submitted' as const, submittedAtMs: now, lastSeenAtMs: now }
      : p
  );
  const allSubmitted = nextParticipants.every((p) => Boolean(ranked[p.uid]));
  const updatedRoom: GroupRoomDoc = {
    ...params.room,
    status: allSubmitted ? 'completed' : params.room.status,
    completedAtMs: allSubmitted ? now : params.room.completedAtMs,
    participants: nextParticipants,
    results: ranked,
    updatedAtMs: now,
  };

  const ok = await syncGroupSubmissionToFirestore(updatedRoom, ranked[params.uid] || result);
  if (!ok) {
    return { ok: false, error: 'Failed to save your group exam submission.' };
  }
  return { ok: true, room: updatedRoom };
}

export async function cancelGroupRoomInFirestore(
  room: GroupRoomDoc,
  actorUid: string
): Promise<{ ok: boolean; room?: GroupRoomDoc; hardDeleted?: boolean; error?: string }> {
  const safeActorUid = sanitizeFirestoreActorId(actorUid, actorUid);
  if (room.hostUid !== actorUid && room.hostUid !== safeActorUid) {
    return { ok: false, error: 'Only the room host may cancel the room.' };
  }
  const hasResults = Object.keys(room.results || {}).length > 0;
  if (!hasResults) {
    const del = await hardDeleteGroupRoomFromFirestore(room.roomId);
    await deleteDoc(doc(db, 'tests', `group_${room.roomId}`)).catch(() => {});
    if (del.deleted) {
      forgetFirestoreGroupRoomId(actorUid, room.roomId);
      return {
        ok: true,
        hardDeleted: true,
        room: { ...room, status: 'cancelled', updatedAtMs: Date.now() },
      };
    }
  }
  const cancelled: GroupRoomDoc = {
    ...room,
    status: 'cancelled',
    updatedAtMs: Date.now(),
  };
  await syncGroupRoomToFirestore(cancelled, { isCreate: false, actorUid });
  return { ok: true, hardDeleted: false, room: cancelled };
}

