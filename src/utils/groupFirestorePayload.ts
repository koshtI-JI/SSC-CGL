import type { GroupParticipantResult, GroupRoomDoc, GroupRoomParticipant } from './groupTestEngine';
import { normalizeRoomCode } from './groupTestEngine';

export const GROUP_PAPER_SENTINEL_ID = 'grp_paper_v1';

export function isValidFirestoreRuleId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

export function sanitizeFirestoreActorId(raw: string, fallback = 'group_user'): string {
  const trimmed = String(raw || '').trim();
  if (isValidFirestoreRuleId(trimmed)) return trimmed;
  const cleaned = trimmed.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return isValidFirestoreRuleId(cleaned) ? cleaned : fallback;
}

export function deriveDeterministicGroupRoomId(roomCode: string): string {
  const clean = normalizeRoomCode(roomCode).replace(/-/g, '');
  return `grp_${clean}`;
}

export function buildGroupPaperQuestionIds(questionIds: string[]): string[] {
  const cleaned = (questionIds || [])
    .filter((id) => typeof id === 'string' && id.trim().length > 0)
    .slice(0, 150);
  if (cleaned.length === 0) return [];
  if (isValidFirestoreRuleId(cleaned[0])) return cleaned;
  return [GROUP_PAPER_SENTINEL_ID, ...cleaned].slice(0, 150);
}

export function buildGroupPaperPayload<TStamp = unknown>(
  params: {
    title: string;
    subjectScope?: 'full' | 'quant' | 'reasoning' | 'english' | 'ga';
    durationMinutes: number;
    positiveMarks: number;
    negativeMarks: number;
    questionIds: string[];
    topicTag?: string;
    createdBy: string;
  },
  serverTime: TStamp
): Record<string, unknown> {
  const safeTitle = `[Group] ${(params.title || 'Friends Group Mock').trim()}`.slice(0, 120);
  const paperQuestionIds = buildGroupPaperQuestionIds(params.questionIds);
  const safePositive = Number.isFinite(Number(params.positiveMarks))
    ? Math.max(0, Math.min(20, Number(params.positiveMarks)))
    : 2;
  const safeNegative = Number.isFinite(Number(params.negativeMarks))
    ? Math.max(0, Math.min(10, Number(params.negativeMarks)))
    : 0.5;
  const payload: Record<string, unknown> = {
    title: safeTitle.length >= 2 ? safeTitle : '[Group] Mock',
    subjectScope: (params.subjectScope || 'full').slice(0, 40),
    durationMinutes: Math.max(1, Math.min(240, Math.round(Number(params.durationMinutes) || 10))),
    positiveMarks: safePositive,
    negativeMarks: safeNegative,
    questionIds: paperQuestionIds,
    questionCount: paperQuestionIds.length,
    published: false,
    createdBy: sanitizeFirestoreActorId(params.createdBy, 'group_host'),
    createdAt: serverTime,
    updatedAt: serverTime,
  };
  const cleanTopic = (params.topicTag || '').trim();
  if (cleanTopic) {
    payload.topicTag = cleanTopic.slice(0, 80);
  }
  return payload;
}

export function normalizeFirestoreSubmissionStatus(
  status: GroupRoomParticipant['submissionStatus']
): 'joined' | 'in_progress' | 'submitted' | 'timed_out' {
  if (status === 'in_progress' || status === 'submitted' || status === 'timed_out') {
    return status;
  }
  return 'joined';
}

export function buildGroupRoomPayload<TStamp = unknown>(
  room: GroupRoomDoc,
  isCreate: boolean,
  serverTime: TStamp
): Record<string, unknown> {
  const safeStatus = room.status === 'created' ? 'waiting' : room.status;
  const createdAtMs = Math.max(0, Math.round(Number(room.createdAtMs) || Date.now()));
  const expiresAtMs = Math.max(createdAtMs, Math.round(Number(room.expiresAtMs) || createdAtMs + 180 * 60 * 1000));
  const safePositive = Number.isFinite(Number(room.config.positiveMarks))
    ? Math.max(0, Math.min(20, Number(room.config.positiveMarks)))
    : 2;
  const safeNegative = Number.isFinite(Number(room.config.negativeMarks))
    ? Math.max(0, Math.min(10, Number(room.config.negativeMarks)))
    : 0.5;
  const payload: Record<string, unknown> = {
    roomId: room.roomId,
    roomCode: room.roomCode,
    hostUid: sanitizeFirestoreActorId(room.hostUid, 'group_host'),
    hostName: (room.hostName || 'Host').trim().slice(0, 80) || 'Host',
    title: (room.config.title || 'Friends Group Mock').trim().slice(0, 120) || 'Friends Group Mock',
    mode: room.config.mode === 'challenge' ? 'challenge' : 'live',
    status: safeStatus,
    durationMinutes: Math.max(1, Math.min(360, Math.round(Number(room.config.durationMinutes) || 10))),
    questionCount: Math.max(1, Math.min(250, Math.round(Number(room.config.questionCount || room.lockedQuestions.length) || 1))),
    positiveMarks: safePositive,
    negativeMarks: safeNegative,
    maxParticipants: Math.max(2, Math.min(20, Math.round(Number(room.config.maxParticipants) || 5))),
    createdAtMs,
    expiresAtMs,
    updatedAtMs: Math.max(0, Math.round(Number(room.updatedAtMs) || Date.now())),
    updatedAt: serverTime,
  };
  if (isCreate) {
    payload.createdAt = serverTime;
  }
  if (typeof room.startedAtMs === 'number' && Number.isFinite(room.startedAtMs)) {
    payload.startedAtMs = Math.max(0, Math.round(room.startedAtMs));
    if (safeStatus === 'running') {
      payload.startedAt = serverTime;
    }
  }
  if (typeof room.endsAtMs === 'number' && Number.isFinite(room.endsAtMs)) {
    payload.endsAtMs = Math.max(0, Math.round(room.endsAtMs));
  }
  if (typeof room.completedAtMs === 'number' && Number.isFinite(room.completedAtMs)) {
    payload.completedAtMs = Math.max(0, Math.round(room.completedAtMs));
  }
  return payload;
}

export function buildGroupRoomMutableUpdatePayload<TStamp = unknown>(
  room: GroupRoomDoc,
  serverTime: TStamp
): Record<string, unknown> {
  const safeStatus = room.status === 'created' ? 'waiting' : room.status;
  const payload: Record<string, unknown> = {
    status: safeStatus,
    updatedAtMs: Math.max(0, Math.round(Number(room.updatedAtMs) || Date.now())),
    updatedAt: serverTime,
  };
  if (typeof room.startedAtMs === 'number' && Number.isFinite(room.startedAtMs)) {
    payload.startedAtMs = Math.max(0, Math.round(room.startedAtMs));
    if (safeStatus === 'running') {
      payload.startedAt = serverTime;
    }
  }
  if (typeof room.endsAtMs === 'number' && Number.isFinite(room.endsAtMs)) {
    payload.endsAtMs = Math.max(0, Math.round(room.endsAtMs));
  }
  if (typeof room.completedAtMs === 'number' && Number.isFinite(room.completedAtMs)) {
    payload.completedAtMs = Math.max(0, Math.round(room.completedAtMs));
  }
  return payload;
}

export function buildParticipantPayload<TStamp = unknown>(
  roomId: string,
  participant: GroupRoomParticipant,
  serverTime: TStamp
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    roomId,
    uid: sanitizeFirestoreActorId(participant.uid, 'participant'),
    displayName: (participant.displayName || 'Participant').trim().slice(0, 80) || 'Participant',
    isHost: Boolean(participant.isHost),
    isGuest: Boolean(participant.isGuest || participant.uid.startsWith('guest_')),
    ready: Boolean(participant.ready),
    connected: Boolean(participant.connected),
    submissionStatus: normalizeFirestoreSubmissionStatus(participant.submissionStatus),
    joinedAtMs: Math.max(0, Math.round(Number(participant.joinedAtMs) || Date.now())),
    lastSeenAtMs: Math.max(0, Math.round(Number(participant.lastSeenAtMs) || Date.now())),
    updatedAt: serverTime,
  };
  if (typeof participant.submittedAtMs === 'number' && Number.isFinite(participant.submittedAtMs)) {
    payload.submittedAtMs = Math.max(0, Math.round(participant.submittedAtMs));
  }
  return payload;
}

export function buildParticipantMutableUpdatePayload<TStamp = unknown>(
  participant: GroupRoomParticipant,
  serverTime: TStamp
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    displayName: (participant.displayName || 'Participant').trim().slice(0, 80) || 'Participant',
    ready: Boolean(participant.ready),
    connected: Boolean(participant.connected),
    submissionStatus: normalizeFirestoreSubmissionStatus(participant.submissionStatus),
    lastSeenAtMs: Math.max(0, Math.round(Number(participant.lastSeenAtMs) || Date.now())),
    updatedAt: serverTime,
  };
  if (typeof participant.submittedAtMs === 'number' && Number.isFinite(participant.submittedAtMs)) {
    payload.submittedAtMs = Math.max(0, Math.round(participant.submittedAtMs));
  }
  return payload;
}

export function buildSubmissionPayload<TStamp = unknown>(
  room: GroupRoomDoc,
  result: GroupParticipantResult,
  serverTime: TStamp
): Record<string, unknown> {
  const participant = room.participants.find((p) => p.uid === result.uid);
  const safeUid = sanitizeFirestoreActorId(result.uid, 'participant');
  return {
    roomId: room.roomId,
    uid: safeUid,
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
    submittedAt: serverTime,
    updatedAt: serverTime,
  };
}

/**
 * Exhaustive list of group room statuses permitted by `firestore.rules`
 * (`allow list: if existing().status in [...]`). Every `groupRooms` collection
 * query must filter by this allowlist (or a subset) so Firestore rules accept it.
 */
export const ALL_FIRESTORE_GROUP_ROOM_STATUSES = [
  'waiting',
  'ready',
  'running',
  'started',
  'completed',
  'cancelled',
  'expired',
] as const;

export function isFirestoreNotFoundError(err: unknown): boolean {
  const code = (err as { code?: string })?.code ?? '';
  const msg = err instanceof Error ? err.message : String(err);
  return code === 'not-found' || msg.includes('No document to update');
}

export function isFirestorePermissionDeniedError(err: unknown): boolean {
  const code = (err as { code?: string })?.code ?? '';
  const msg = err instanceof Error ? err.message : String(err);
  return code === 'permission-denied' || msg.includes('PERMISSION_DENIED') || msg.includes('Missing or insufficient permissions');
}

/**
 * Safely creates or updates a Firestore document when security rules enforce
 * strict `allow create` vs `allow update` schemas.
 *
 * Why this is required: calling `updateDoc` directly on a non-existent document
 * causes Firestore to evaluate `allow update` against a missing `resource` and
 * reject with `permission-denied` (NOT `not-found`), which previously prevented
 * new group-room participants from ever falling through to `setDoc`.
 */
export async function upsertFirestoreRecord(ops: {
  exists: () => Promise<boolean | null>;
  create: () => Promise<void>;
  update: () => Promise<void>;
}): Promise<'created' | 'updated'> {
  const docExists = await ops.exists().catch(() => null);
  if (docExists === true) {
    try {
      await ops.update();
      return 'updated';
    } catch (updateErr) {
      if (isFirestoreNotFoundError(updateErr) || isFirestorePermissionDeniedError(updateErr)) {
        await ops.create();
        return 'created';
      }
      throw updateErr;
    }
  }

  try {
    await ops.create();
    return 'created';
  } catch (createErr) {
    if (isFirestorePermissionDeniedError(createErr)) {
      // Handle race condition where the document was created concurrently or `exists()` read failed.
      await ops.update();
      return 'updated';
    }
    throw createErr;
  }
}

