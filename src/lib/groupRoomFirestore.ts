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
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { isFirestoreQuotaExceeded, isQuotaExceededError, markFirestoreQuotaExceeded } from '../utils/firestoreQuota';
import { shouldHardDeleteGroupRoom } from '../utils/dataReplacementPolicy';
import {
  rankGroupResults,
  type GroupParticipantResult,
  type GroupRoomDoc,
  type GroupRoomParticipant,
} from '../utils/groupTestEngine';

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

function buildGroupRoomPayload(room: GroupRoomDoc, isCreate: boolean): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    roomId: room.roomId,
    roomCode: room.roomCode,
    hostUid: room.hostUid,
    hostName: room.hostName,
    title: room.config.title.slice(0, 120),
    mode: room.config.mode,
    status: room.status,
    durationMinutes: Math.max(1, Math.round(room.config.durationMinutes)),
    questionCount: Math.max(1, Math.round(room.config.questionCount || room.lockedQuestions.length)),
    positiveMarks: Number(room.config.positiveMarks),
    negativeMarks: Number(room.config.negativeMarks),
    maxParticipants: Math.max(2, Math.min(20, Math.round(room.config.maxParticipants || 5))),
    createdAtMs: Math.round(room.createdAtMs),
    expiresAtMs: Math.round(room.expiresAtMs),
    updatedAtMs: Math.round(room.updatedAtMs || Date.now()),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  if (typeof room.startedAtMs === 'number') {
    payload.startedAtMs = Math.round(room.startedAtMs);
    if (room.status === 'running') {
      payload.startedAt = serverTimestamp();
    }
  }
  if (typeof room.endsAtMs === 'number') {
    payload.endsAtMs = Math.round(room.endsAtMs);
  }
  if (typeof room.completedAtMs === 'number') {
    payload.completedAtMs = Math.round(room.completedAtMs);
  }
  return payload;
}

function buildParticipantPayload(
  roomId: string,
  participant: GroupRoomParticipant
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    roomId,
    uid: participant.uid,
    displayName: participant.displayName.slice(0, 80),
    isHost: Boolean(participant.isHost),
    isGuest: Boolean(participant.isGuest || participant.uid.startsWith('guest_')),
    ready: Boolean(participant.ready),
    connected: Boolean(participant.connected),
    submissionStatus: participant.submissionStatus,
    joinedAtMs: Math.round(participant.joinedAtMs),
    lastSeenAtMs: Math.round(participant.lastSeenAtMs || Date.now()),
    updatedAt: serverTimestamp(),
  };
  if (typeof participant.submittedAtMs === 'number') {
    payload.submittedAtMs = Math.round(participant.submittedAtMs);
  }
  return payload;
}

function buildSubmissionPayload(
  room: GroupRoomDoc,
  result: GroupParticipantResult
): Record<string, unknown> {
  const participant = room.participants.find((p) => p.uid === result.uid);
  return {
    roomId: room.roomId,
    uid: result.uid,
    displayName: (participant?.displayName || result.displayName).slice(0, 80),
    isHost: Boolean(participant ? participant.isHost : result.uid === room.hostUid),
    isGuest: Boolean(participant?.isGuest ?? result.isGuest ?? result.uid.startsWith('guest_')),
    score: Number(result.score),
    maxScore: Number(result.maxScore),
    accuracy: Number(result.accuracy),
    correctCount: Math.max(0, Math.round(result.correctCount)),
    wrongCount: Math.max(0, Math.round(result.wrongCount)),
    skippedCount: Math.max(0, Math.round(result.skippedCount)),
    totalTimeSec: Math.max(0, Math.round(result.totalTimeSec)),
    completionStatus: result.completionStatus === 'auto_submitted' ? 'auto_submitted' : 'submitted',
    submittedAtMs: Math.round(result.submittedAtMs || Date.now()),
    submittedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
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
  try {
    await setDoc(
      doc(db, 'groupRooms', room.roomId),
      buildGroupRoomPayload(room, Boolean(options?.isCreate)),
      { merge: true }
    );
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
  const path = `groupRooms/${roomId}/participants/${participant.uid}`;
  try {
    await setDoc(
      doc(db, 'groupRooms', roomId, 'participants', participant.uid),
      buildParticipantPayload(roomId, participant),
      { merge: true }
    );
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
  const subPath = `groupRooms/${room.roomId}/submissions/${result.uid}`;
  try {
    await setDoc(
      doc(db, 'groupRooms', room.roomId, 'submissions', result.uid),
      buildSubmissionPayload(room, result),
      { merge: true }
    );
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
        collection(db, 'groupRooms', roomId, 'participants'),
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
        collection(db, 'groupRooms', roomId, 'submissions'),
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
    const subsSnap = await getDocs(collection(db, 'groupRooms', roomId, 'submissions'));
    if (!subsSnap.empty) {
      return { deleted: false, preservedBecauseResultsExist: true };
    }

    const partsSnap = await getDocs(collection(db, 'groupRooms', roomId, 'participants'));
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
    const roomsSnap = await getDocs(collection(db, 'groupRooms'));
    const purgedRoomIds: string[] = [];
    let preservedCount = 0;

    for (const roomDoc of roomsSnap.docs) {
      const data = roomDoc.data() as FirestoreGroupRoomSummary;
      const subsSnap = await getDocs(collection(db, 'groupRooms', roomDoc.id, 'submissions'));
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
