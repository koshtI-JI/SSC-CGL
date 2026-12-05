import type {
  QuestionDoc,
  QuestionResponseState,
  ScoringConfig,
  SectionStatsMap,
  SubjectKey,
} from '../types/exam';
import { calculateTestOutcome, type CalculatedTestOutcome } from './examEngine';

export type GroupRoomStatus =
  | 'created'
  | 'waiting'
  | 'ready'
  | 'running'
  | 'completed'
  | 'cancelled'
  | 'expired';

export type GroupRoomMode = 'live' | 'challenge';

export type GroupRoomScope = 'full' | 'sectional' | 'micro_topic';

export interface GroupRoomParticipant {
  uid: string;
  displayName: string;
  isHost: boolean;
  isGuest?: boolean;
  ready: boolean;
  connected: boolean;
  joinedAtMs: number;
  lastSeenAtMs: number;
  submittedAtMs?: number;
  submissionStatus: 'joined' | 'ready' | 'in_progress' | 'submitted' | 'timed_out' | 'disconnected';
}

export interface GroupParticipantResult {
  uid: string;
  displayName: string;
  isGuest?: boolean;
  rank: number;
  tied: boolean;
  score: number;
  maxScore: number;
  accuracy: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  totalTimeSec: number;
  completionStatus: 'submitted' | 'auto_submitted' | 'pending';
  sectionStats: SectionStatsMap;
  topicBreakdown: Record<string, { correct: number; wrong: number; skipped: number }>;
  submittedAtMs: number;
}

export interface GroupRoomConfig {
  title: string;
  mode: GroupRoomMode;
  scope: GroupRoomScope;
  subjectScope: 'full' | SubjectKey;
  subjectId?: string;
  subSectionId?: string;
  microTopicId?: string;
  microTopicTitle?: string;
  testId?: string;
  questionIds: string[];
  questionCount: number;
  durationMinutes: number;
  positiveMarks: number;
  negativeMarks: number;
  maxParticipants: number;
  revealExplanationsAfterCompletion: boolean;
  scheduledStartAtMs?: number;
  challengeDeadlineAtMs?: number;
}

export interface GroupRoomDoc {
  schemaVersion: number;
  roomId: string;
  roomCode: string;
  hostUid: string;
  hostName: string;
  status: GroupRoomStatus;
  config: GroupRoomConfig;
  /** Locked question snapshot so every participant attempts the exact same paper */
  lockedQuestions: QuestionDoc[];
  participants: GroupRoomParticipant[];
  /** Authoritative server timestamps */
  createdAtMs: number;
  expiresAtMs: number;
  startedAtMs?: number;
  endsAtMs?: number;
  completedAtMs?: number;
  results: Record<string, GroupParticipantResult>;
  updatedAtMs: number;
}

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateSecureRoomCode(length = 8): string {
  const bytes = new Uint8Array(length);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
  }
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

export function normalizeRoomCode(raw: string): string {
  const cleaned = String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (cleaned.length === 8) {
    return `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
  }
  return String(raw || '').trim().toUpperCase();
}

export function canJoinGroupRoom(
  room: GroupRoomDoc,
  uid: string,
  nowMs: number = Date.now()
): { allowed: boolean; reason?: string } {
  const alreadyInRoom = room.participants.some((p) => p.uid === uid);

  if (room.status === 'cancelled') {
    return { allowed: false, reason: 'This group test room was cancelled by the host.' };
  }
  if (room.status === 'completed') {
    return alreadyInRoom
      ? { allowed: true }
      : { allowed: false, reason: 'This group test has already completed.' };
  }
  if (room.status === 'expired' || nowMs > room.expiresAtMs) {
    return alreadyInRoom
      ? { allowed: true }
      : { allowed: false, reason: 'This group room invitation has expired.' };
  }
  if (
    room.config.mode === 'challenge' &&
    room.config.challengeDeadlineAtMs &&
    nowMs > room.config.challengeDeadlineAtMs &&
    !alreadyInRoom
  ) {
    return { allowed: false, reason: 'The Group Challenge participation deadline has passed.' };
  }
  if (room.status === 'running' && room.config.mode === 'live' && !alreadyInRoom) {
    return { allowed: false, reason: 'Live group test is already running and locked for new entrants.' };
  }
  if (!alreadyInRoom && room.participants.length >= room.config.maxParticipants) {
    return { allowed: false, reason: `Room is full (maximum ${room.config.maxParticipants} participants).` };
  }
  return { allowed: true };
}

export function computeAuthoritativeRemainingSec(
  room: Pick<GroupRoomDoc, 'status' | 'endsAtMs' | 'config'>,
  nowMs: number = Date.now()
): number {
  if (room.status === 'running' && typeof room.endsAtMs === 'number') {
    return Math.max(0, Math.ceil((room.endsAtMs - nowMs) / 1000));
  }
  return Math.max(60, room.config.durationMinutes * 60);
}

/**
 * Computes participant result strictly using the existing canonical `calculateTestOutcome` engine
 * so group scores NEVER diverge from individual TCS iON exam scores.
 */
export function evaluateGroupParticipantSubmission(params: {
  room: GroupRoomDoc;
  uid: string;
  displayName: string;
  isGuest?: boolean;
  responses: Record<string, QuestionResponseState>;
  totalTimeSec: number;
  scoringConfig: ScoringConfig;
  autoSubmitted?: boolean;
  nowMs?: number;
}): { outcome: CalculatedTestOutcome; result: GroupParticipantResult } {
  const outcome = calculateTestOutcome(
    params.room.lockedQuestions,
    params.responses,
    {
      positiveMarks: params.room.config.positiveMarks,
      negativeMarks: params.room.config.negativeMarks,
    },
    params.scoringConfig
  );

  const topicBreakdown: Record<string, { correct: number; wrong: number; skipped: number }> = {};
  for (const q of params.room.lockedQuestions) {
    const label = q.topic || q.microTopicId || q.subject;
    if (!topicBreakdown[label]) {
      topicBreakdown[label] = { correct: 0, wrong: 0, skipped: 0 };
    }
    const resp = params.responses[q.id];
    if (!resp || resp.selectedIndex < 0) {
      topicBreakdown[label].skipped += 1;
    } else if (resp.selectedIndex === q.correctIndex) {
      topicBreakdown[label].correct += 1;
    } else {
      topicBreakdown[label].wrong += 1;
    }
  }

  return {
    outcome,
    result: {
      uid: params.uid,
      displayName: params.displayName,
      isGuest: Boolean(params.isGuest),
      rank: 1,
      tied: false,
      score: outcome.score,
      maxScore: outcome.maxScore,
      accuracy: outcome.accuracy,
      correctCount: outcome.correctCount,
      wrongCount: outcome.wrongCount,
      skippedCount: outcome.skippedCount,
      totalTimeSec: Math.max(0, Math.round(params.totalTimeSec)),
      completionStatus: params.autoSubmitted ? 'auto_submitted' : 'submitted',
      sectionStats: outcome.sectionStats,
      topicBreakdown,
      submittedAtMs: params.nowMs ?? Date.now(),
    },
  };
}

/**
 * Strict Host Start Gate:
 * Returns `canStart: true` ONLY when 100% of joined participants are marked Ready.
 * If even a single participant (host or member) has not clicked Ready, returns `canStart: false`.
 */
export function canStartGroupRoom(room: Pick<GroupRoomDoc, 'status' | 'participants' | 'config'>): {
  canStart: boolean;
  readyCount: number;
  totalCount: number;
  notReadyNames: string[];
  reason?: string;
} {
  const totalCount = room.participants.length;
  const notReady = room.participants.filter((p) => !p.ready);
  const readyCount = totalCount - notReady.length;

  if (room.status !== 'waiting' && room.status !== 'ready') {
    return {
      canStart: false,
      readyCount,
      totalCount,
      notReadyNames: notReady.map((p) => p.displayName),
      reason: `Room cannot be started while "${room.status}".`,
    };
  }

  if (totalCount === 0) {
    return {
      canStart: false,
      readyCount: 0,
      totalCount: 0,
      notReadyNames: [],
      reason: 'No participants in the room.',
    };
  }

  if (notReady.length > 0) {
    return {
      canStart: false,
      readyCount,
      totalCount,
      notReadyNames: notReady.map((p) => p.displayName),
      reason: 'Waiting for all members to be ready...',
    };
  }

  return {
    canStart: true,
    readyCount,
    totalCount,
    notReadyNames: [],
  };
}

/**
 * Deterministic competition ranking with explicit tie handling:
 * Primary: higher score -> Secondary: higher accuracy -> Tertiary: lower time taken.
 * Participants matching all three share the same rank with `tied: true`.
 */
export function rankGroupResults(
  resultsMap: Record<string, GroupParticipantResult>
): GroupParticipantResult[] {
  const list = Object.values(resultsMap).map((r) => ({ ...r }));
  list.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
    if (a.totalTimeSec !== b.totalTimeSec) return a.totalTimeSec - b.totalTimeSec;
    return a.displayName.localeCompare(b.displayName);
  });

  for (let i = 0; i < list.length; i += 1) {
    if (i === 0) {
      list[i].rank = 1;
    } else {
      const prev = list[i - 1];
      const curr = list[i];
      const isExactTie =
        curr.score === prev.score &&
        curr.accuracy === prev.accuracy &&
        curr.totalTimeSec === prev.totalTimeSec;
      list[i].rank = isExactTie ? prev.rank : i + 1;
    }
  }

  const rankCounts = new Map<number, number>();
  for (const r of list) {
    rankCounts.set(r.rank, (rankCounts.get(r.rank) ?? 0) + 1);
  }
  for (const r of list) {
    r.tied = (rankCounts.get(r.rank) ?? 0) > 1;
  }

  return list;
}

export interface GroupStandingRow {
  uid: string;
  displayName: string;
  isHost: boolean;
  isGuest: boolean;
  submitted: boolean;
  rank: number | null;
  tied: boolean;
  score: number;
  maxScore: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  accuracy: number;
  totalTimeSec: number;
  completionStatus: 'submitted' | 'auto_submitted' | 'pending';
}

/**
 * Builds the complete top-to-bottom group standings table:
 * - Ranked submitted participants (#1 down to Last)
 * - Followed by any participants still in progress (`submitted: false`, `rank: null`)
 * Enriches each row with `isHost` and `isGuest` flags from the participant roster.
 */
export function buildFullGroupStandings(room: GroupRoomDoc): {
  totalParticipants: number;
  submittedCount: number;
  rows: GroupStandingRow[];
} {
  const participantByUid = new Map(room.participants.map((p) => [p.uid, p]));
  const rankedSubmitted = rankGroupResults(room.results || {});
  const submittedUids = new Set<string>();
  const defaultMaxScore = Number(
    (room.lockedQuestions.length * room.config.positiveMarks).toFixed(2)
  );

  const rows: GroupStandingRow[] = rankedSubmitted.map((res) => {
    submittedUids.add(res.uid);
    const p = participantByUid.get(res.uid);
    return {
      uid: res.uid,
      displayName: p?.displayName || res.displayName,
      isHost: p ? p.isHost : res.uid === room.hostUid,
      isGuest: Boolean(p?.isGuest ?? res.isGuest ?? res.uid.startsWith('guest_')),
      submitted: true,
      rank: res.rank,
      tied: res.tied,
      score: res.score,
      maxScore: res.maxScore,
      correctCount: res.correctCount,
      wrongCount: res.wrongCount,
      skippedCount: res.skippedCount,
      accuracy: res.accuracy,
      totalTimeSec: res.totalTimeSec,
      completionStatus: res.completionStatus,
    };
  });

  // Append remaining participants who haven't submitted yet
  for (const p of room.participants) {
    if (submittedUids.has(p.uid)) continue;
    rows.push({
      uid: p.uid,
      displayName: p.displayName,
      isHost: p.isHost,
      isGuest: Boolean(p.isGuest || p.uid.startsWith('guest_')),
      submitted: false,
      rank: null,
      tied: false,
      score: 0,
      maxScore: defaultMaxScore,
      correctCount: 0,
      wrongCount: 0,
      skippedCount: room.lockedQuestions.length,
      accuracy: 0,
      totalTimeSec: 0,
      completionStatus: 'pending',
    });
  }

  return {
    totalParticipants: Math.max(room.participants.length, rows.length),
    submittedCount: rankedSubmitted.length,
    rows,
  };
}

export function buildGroupInviteUrl(roomCode: string, origin: string, baseUrl: string = '/'): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${cleanOrigin}${cleanBase}?groupRoom=${encodeURIComponent(roomCode)}`;
}

export function extractGroupRoomCodeFromSearch(search: string, hash: string = ''): string | null {
  try {
    const params = new URLSearchParams(search);
    const code = params.get('groupRoom');
    if (code && code.trim()) return normalizeRoomCode(code);
  } catch {
    // ignore
  }
  const qIdx = hash.indexOf('?');
  if (qIdx >= 0) {
    try {
      const hParams = new URLSearchParams(hash.slice(qIdx + 1));
      const code = hParams.get('groupRoom');
      if (code && code.trim()) return normalizeRoomCode(code);
    } catch {
      // ignore
    }
  }
  return null;
}
