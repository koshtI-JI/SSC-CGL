import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SCORING_CONFIG, type QuestionDoc } from '../types/exam';
import {
  buildFullGroupStandings,
  canJoinGroupRoom,
  canStartGroupRoom,
  computeAuthoritativeRemainingSec,
  evaluateGroupParticipantSubmission,
  generateSecureRoomCode,
  normalizeRoomCode,
  rankGroupResults,
  type GroupRoomDoc,
} from './groupTestEngine';
import {
  GROUP_PAPER_SENTINEL_ID,
  buildGroupPaperPayload,
  buildGroupPaperQuestionIds,
  buildGroupRoomMutableUpdatePayload,
  buildGroupRoomPayload,
  buildParticipantMutableUpdatePayload,
  buildParticipantPayload,
  buildSubmissionPayload,
  deriveDeterministicGroupRoomId,
  isValidFirestoreRuleId,
  sanitizeFirestoreActorId,
} from './groupFirestorePayload';
import { GroupRoomHub } from '../../server/groupRoomHub';
import type { GithubGatewayStore } from '../../server/githubGatewayStore';

const SAMPLE_QS: QuestionDoc[] = [
  {
    id: 'gq1',
    subject: 'quant',
    topic: 'Percentage',
    difficulty: 'easy',
    source: 'Bank',
    questionEn: 'What is 20% of 150?',
    optionsEn: ['20', '25', '30', '35'],
    correctIndex: 2,
    createdBy: 'admin',
  },
  {
    id: 'gq2',
    subject: 'ga',
    topic: 'Indus Valley Civilization',
    difficulty: 'medium',
    source: 'Bank',
    questionEn: 'The Great Bath was discovered at?',
    optionsEn: ['Harappa', 'Mohenjo-daro', 'Lothal', 'Kalibangan'],
    correctIndex: 1,
    createdBy: 'admin',
  },
];

function makeRoom(overrides?: Partial<GroupRoomDoc>): GroupRoomDoc {
  const now = 1_700_000_000_000;
  return {
    schemaVersion: 1,
    roomId: 'grp_test_1',
    roomCode: 'ABCD-2345',
    hostUid: 'student_a',
    hostName: 'Host A',
    status: 'waiting',
    config: {
      title: 'Evening CGL Sprint',
      mode: 'live',
      scope: 'sectional',
      subjectScope: 'full',
      questionIds: ['gq1', 'gq2'],
      questionCount: 2,
      durationMinutes: 10,
      positiveMarks: 2,
      negativeMarks: 0.5,
      maxParticipants: 4,
      revealExplanationsAfterCompletion: true,
    },
    lockedQuestions: SAMPLE_QS,
    participants: [
      {
        uid: 'student_a',
        displayName: 'Host A',
        isHost: true,
        ready: true,
        connected: true,
        joinedAtMs: now,
        lastSeenAtMs: now,
        submissionStatus: 'joined',
      },
    ],
    createdAtMs: now,
    expiresAtMs: now + 60 * 60 * 1000,
    results: {},
    updatedAtMs: now,
    ...overrides,
  };
}

test('generateSecureRoomCode creates formatted 8-char code and normalizeRoomCode handles raw input', () => {
  const code = generateSecureRoomCode(8);
  assert.match(code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.equal(normalizeRoomCode('abcd2345'), 'ABCD-2345');
});

test('canJoinGroupRoom rejects expired, cancelled, completed, running-live, and full rooms', () => {
  const now = 1_700_000_000_000;
  const waitingRoom = makeRoom();
  assert.equal(canJoinGroupRoom(waitingRoom, 'student_b', now + 1000).allowed, true);
  assert.equal(canJoinGroupRoom(waitingRoom, 'student_b', now + 2 * 60 * 60 * 1000).allowed, false);
  assert.equal(canJoinGroupRoom(makeRoom({ status: 'cancelled' }), 'student_b', now).allowed, false);
  assert.equal(canJoinGroupRoom(makeRoom({ status: 'completed' }), 'student_b', now).allowed, false);
  assert.equal(canJoinGroupRoom(makeRoom({ status: 'running' }), 'student_b', now).allowed, false);
  // Existing participant can still reconnect during running room
  assert.equal(canJoinGroupRoom(makeRoom({ status: 'running' }), 'student_a', now).allowed, true);
});

test('group scoring reuses canonical examEngine math and ranks ties deterministically', () => {
  const room = makeRoom({ status: 'running', startedAtMs: 1_700_000_000_000, endsAtMs: 1_700_000_600_000 });
  assert.equal(computeAuthoritativeRemainingSec(room, 1_700_000_120_000), 480);

  const a = evaluateGroupParticipantSubmission({
    room,
    uid: 'student_a',
    displayName: 'Aspirant A',
    responses: {
      gq1: { questionId: 'gq1', visited: true, selectedIndex: 2, markedForReview: false, timeSpentSec: 15 },
      gq2: { questionId: 'gq2', visited: true, selectedIndex: 1, markedForReview: false, timeSpentSec: 20 },
    },
    totalTimeSec: 35,
    scoringConfig: DEFAULT_SCORING_CONFIG,
  }).result;

  const b = evaluateGroupParticipantSubmission({
    room,
    uid: 'student_b',
    displayName: 'Aspirant B',
    responses: {
      gq1: { questionId: 'gq1', visited: true, selectedIndex: 2, markedForReview: false, timeSpentSec: 15 },
      gq2: { questionId: 'gq2', visited: true, selectedIndex: 1, markedForReview: false, timeSpentSec: 20 },
    },
    totalTimeSec: 35,
    scoringConfig: DEFAULT_SCORING_CONFIG,
  }).result;

  const c = evaluateGroupParticipantSubmission({
    room,
    uid: 'student_c',
    displayName: 'Aspirant C',
    responses: {
      gq1: { questionId: 'gq1', visited: true, selectedIndex: 2, markedForReview: false, timeSpentSec: 10 },
      gq2: { questionId: 'gq2', visited: true, selectedIndex: 0, markedForReview: false, timeSpentSec: 10 },
    },
    totalTimeSec: 20,
    scoringConfig: DEFAULT_SCORING_CONFIG,
  }).result;

  assert.equal(a.score, 4);
  assert.equal(c.score, 1.5); // +2 - 0.5

  const ranked = rankGroupResults({ student_a: a, student_b: b, student_c: c });
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[0].tied, true);
  assert.equal(ranked[1].rank, 1);
  assert.equal(ranked[1].tied, true);
  assert.equal(ranked[2].rank, 3);
  assert.equal(ranked[2].tied, false);
});

test('canStartGroupRoom strictly enforces 100% of participants Ready', () => {
  const now = 1_700_000_000_000;
  const roomNotReady = makeRoom({
    participants: [
      {
        uid: 'student_a',
        displayName: 'Host A',
        isHost: true,
        ready: true,
        connected: true,
        joinedAtMs: now,
        lastSeenAtMs: now,
        submissionStatus: 'joined',
      },
      {
        uid: 'guest_001',
        displayName: 'Guest Priya',
        isHost: false,
        isGuest: true,
        ready: false,
        connected: true,
        joinedAtMs: now,
        lastSeenAtMs: now,
        submissionStatus: 'joined',
      },
    ],
  });

  const gateBlocked = canStartGroupRoom(roomNotReady);
  assert.equal(gateBlocked.canStart, false);
  assert.equal(gateBlocked.readyCount, 1);
  assert.equal(gateBlocked.totalCount, 2);
  assert.deepEqual(gateBlocked.notReadyNames, ['Guest Priya']);

  const roomAllReady = makeRoom({
    participants: roomNotReady.participants.map((p) => ({ ...p, ready: true })),
  });
  const gateOpen = canStartGroupRoom(roomAllReady);
  assert.equal(gateOpen.canStart, true);
  assert.equal(gateOpen.readyCount, 2);
  assert.equal(gateOpen.totalCount, 2);
});

test('buildFullGroupStandings lists ranked submitted members top-to-bottom plus pending members with guest flags', () => {
  const now = 1_700_000_000_000;
  const room = makeRoom({
    status: 'running',
    participants: [
      {
        uid: 'student_a',
        displayName: 'Host A',
        isHost: true,
        ready: true,
        connected: true,
        joinedAtMs: now,
        lastSeenAtMs: now,
        submissionStatus: 'submitted',
      },
      {
        uid: 'guest_001',
        displayName: 'Guest Priya',
        isHost: false,
        isGuest: true,
        ready: true,
        connected: true,
        joinedAtMs: now,
        lastSeenAtMs: now,
        submissionStatus: 'submitted',
      },
      {
        uid: 'student_c',
        displayName: 'Member C',
        isHost: false,
        ready: true,
        connected: true,
        joinedAtMs: now,
        lastSeenAtMs: now,
        submissionStatus: 'in_progress',
      },
    ],
  });

  const hostRes = evaluateGroupParticipantSubmission({
    room,
    uid: 'student_a',
    displayName: 'Host A',
    responses: {
      gq1: { questionId: 'gq1', visited: true, selectedIndex: 2, markedForReview: false, timeSpentSec: 12 },
      gq2: { questionId: 'gq2', visited: true, selectedIndex: 0, markedForReview: false, timeSpentSec: 15 },
    },
    totalTimeSec: 27,
    scoringConfig: DEFAULT_SCORING_CONFIG,
  }).result;

  const guestRes = evaluateGroupParticipantSubmission({
    room,
    uid: 'guest_001',
    displayName: 'Guest Priya',
    isGuest: true,
    responses: {
      gq1: { questionId: 'gq1', visited: true, selectedIndex: 2, markedForReview: false, timeSpentSec: 10 },
      gq2: { questionId: 'gq2', visited: true, selectedIndex: 1, markedForReview: false, timeSpentSec: 10 },
    },
    totalTimeSec: 20,
    scoringConfig: DEFAULT_SCORING_CONFIG,
  }).result;

  room.results = { student_a: hostRes, guest_001: guestRes };

  const standings = buildFullGroupStandings(room);
  assert.equal(standings.totalParticipants, 3);
  assert.equal(standings.submittedCount, 2);
  assert.equal(standings.rows[0].uid, 'guest_001');
  assert.equal(standings.rows[0].rank, 1);
  assert.equal(standings.rows[0].isGuest, true);
  assert.equal(standings.rows[1].uid, 'student_a');
  assert.equal(standings.rows[1].rank, 2);
  assert.equal(standings.rows[1].isHost, true);
  assert.equal(standings.rows[2].uid, 'student_c');
  assert.equal(standings.rows[2].submitted, false);
  assert.equal(standings.rows[2].rank, null);
});

test('buildGroupPaperPayload handles 131-char static bank IDs and avoids V2-only fields', () => {
  const longStaticId =
    'bank_tier1_ga_polity__which_article_of_the_indian_constitution_deals_with_special_address_by_the_president_in_parliament_question_01';
  assert.ok(longStaticId.length > 128);
  assert.equal(isValidFirestoreRuleId(longStaticId), false);

  const ids = buildGroupPaperQuestionIds([longStaticId, 'gq1']);
  assert.equal(ids[0], GROUP_PAPER_SENTINEL_ID);
  assert.equal(isValidFirestoreRuleId(ids[0]), true);
  assert.deepEqual(ids, [GROUP_PAPER_SENTINEL_ID, longStaticId, 'gq1']);

  const payload = buildGroupPaperPayload(
    {
      title: 'Static GA Clash',
      subjectScope: 'ga',
      durationMinutes: 12,
      positiveMarks: 2,
      negativeMarks: 0.5,
      questionIds: [longStaticId, 'gq1'],
      topicTag: 'Polity',
      createdBy: 'omkoshti2@gmail.com',
    },
    'SERVER_TS'
  );

  assert.equal(payload.questionCount, 3);
  assert.deepEqual(payload.questionIds, [GROUP_PAPER_SENTINEL_ID, longStaticId, 'gq1']);
  assert.equal(payload.published, false);
  assert.equal('assessmentType' in payload, false);
  assert.equal('expiresAtMs' in payload, false);
  assert.equal(isValidFirestoreRuleId(String(payload.createdBy)), true);
  assert.equal(sanitizeFirestoreActorId('omkoshti2@gmail.com'), 'omkoshti2_gmail_com');
});

test('mutable group room and participant update payloads exclude immutable rule keys', () => {
  const room = makeRoom({
    status: 'running',
    startedAtMs: 1_700_000_000_000,
    endsAtMs: 1_700_000_600_000,
    updatedAtMs: 1_700_000_010_000,
  });

  const createPayload = buildGroupRoomPayload(makeRoom(), true, 'SERVER_TS');
  assert.equal(createPayload.createdAt, 'SERVER_TS');
  assert.equal(createPayload.updatedAt, 'SERVER_TS');

  const mutableRoomKeys = Object.keys(buildGroupRoomMutableUpdatePayload(room, 'SERVER_TS'));
  const allowedRoomKeys = new Set([
    'status',
    'startedAt',
    'startedAtMs',
    'endsAtMs',
    'completedAtMs',
    'updatedAtMs',
    'updatedAt',
  ]);
  for (const key of mutableRoomKeys) {
    assert.ok(allowedRoomKeys.has(key), `Unexpected mutable room key: ${key}`);
  }
  assert.equal('createdAt' in buildGroupRoomMutableUpdatePayload(room, 'SERVER_TS'), false);
  assert.equal('roomId' in buildGroupRoomMutableUpdatePayload(room, 'SERVER_TS'), false);

  const partCreate = buildParticipantPayload(room.roomId, room.participants[0], 'SERVER_TS');
  assert.equal(partCreate.roomId, room.roomId);

  const mutablePartPayload = buildParticipantMutableUpdatePayload(room.participants[0], 'SERVER_TS');
  const allowedParticipantKeys = new Set([
    'displayName',
    'ready',
    'connected',
    'submissionStatus',
    'submittedAtMs',
    'lastSeenAtMs',
    'updatedAt',
  ]);
  for (const key of Object.keys(mutablePartPayload)) {
    assert.ok(allowedParticipantKeys.has(key), `Unexpected mutable participant key: ${key}`);
  }
  assert.equal('joinedAtMs' in mutablePartPayload, false);
  assert.equal('isHost' in mutablePartPayload, false);

  const subPayload = buildSubmissionPayload(
    room,
    {
      uid: 'student_a',
      displayName: 'Host A',
      rank: 1,
      tied: false,
      score: 4,
      maxScore: 4,
      accuracy: 100,
      correctCount: 2,
      wrongCount: 0,
      skippedCount: 0,
      totalTimeSec: 30,
      completionStatus: 'submitted',
      sectionStats: {
        quant: { correct: 1, wrong: 0, skipped: 0, timeSec: 15 },
        reasoning: { correct: 0, wrong: 0, skipped: 0, timeSec: 0 },
        english: { correct: 0, wrong: 0, skipped: 0, timeSec: 0 },
        ga: { correct: 1, wrong: 0, skipped: 0, timeSec: 15 },
      },
      topicBreakdown: {},
      submittedAtMs: 1_700_000_030_000,
    },
    'SERVER_TS'
  );
  assert.equal(subPayload.submittedAt, 'SERVER_TS');
  assert.equal(subPayload.updatedAt, 'SERVER_TS');
});

test('GroupRoomHub.createRoom produces deterministic grp_<CODE> roomId for direct Firestore getDoc lookup', async () => {
  const storeStub = {
    listLocalDocsInPrefix: () => [],
    writeDoc: async () => ({ ok: true }),
    deleteDoc: async () => ({ ok: true }),
  } as unknown as GithubGatewayStore;
  const hub = new GroupRoomHub(storeStub);

  const res = await hub.createRoom({
    actor: { uid: 'student_om', loginId: 'omkoshti2@gmail.com', displayName: 'Om Koshti', role: 'student' },
    config: {
      title: 'Deterministic ID Test',
      mode: 'live',
      scope: 'full',
      subjectScope: 'full',
      questionIds: ['gq1', 'gq2'],
      questionCount: 2,
      durationMinutes: 10,
      positiveMarks: 2,
      negativeMarks: 0.5,
      maxParticipants: 4,
      revealExplanationsAfterCompletion: true,
    },
    lockedQuestions: SAMPLE_QS,
  });

  assert.equal(res.ok, true);
  assert.ok(res.room);
  assert.equal(res.room.roomId, deriveDeterministicGroupRoomId(res.room.roomCode));
  assert.equal(isValidFirestoreRuleId(res.room.roomId), true);
});

