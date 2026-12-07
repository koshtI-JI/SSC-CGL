import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APPLIED_RESET_EPOCH_PREFIX,
  buildFreshLeaderboardPatch,
  buildFreshStudentProfilePatch,
  clearStudentBrowserState,
  getAppliedResetEpochMs,
  isStudentScopedStorageKey,
  purgeStudentFromLocalDbDraft,
  setAppliedResetEpochMs,
  shouldApplyRemoteAccountReset,
  type KeyEnumerableStorage,
} from './studentAccountReset';
import type { LocalFallbackDatabase } from './localFallbackStore';
import { getAllVocabSrsStates, rateVocabCard } from './vocabDeck';
import { loadCalcDrillStats, recordCalcDrillResult } from './calculationDrill';
import {
  loadGiftPreferences,
  loadStarredIds,
  saveGiftPreferences,
  toggleStarredId,
} from './giftAndFocusConfig';

function createMemoryStorage(initial: Record<string, string> = {}): KeyEnumerableStorage {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
    removeItem(key: string) {
      map.delete(key);
    },
  };
}

function createSampleLocalDb(): LocalFallbackDatabase {
  const base = {
    vipInvites: {},
    students: {
      stu_target: {
        uid: 'stu_target',
        loginId: 'rahul01',
        displayName: 'Rahul',
        targetPost: 'Income Tax Inspector',
        slotNumber: 1,
        cohortId: 'ssc_cgl_vip',
        selectedTier: 'tier2',
        dailyQuestionTarget: 350,
        optInPaper2Jso: true,
        optInPaper3Aao: true,
        physicalChecklist: { height: true, walking: true, cycling: true },
        syllabusMastery: {
          quant_geometry: {
            subject: 'quant',
            topic: 'Geometry',
            totalAttempted: 40,
            totalCorrect: 32,
            bestAccuracy: 85,
            lastAccuracy: 80,
            completed: true,
            updatedAtMs: 1000,
          },
        },
        createdAt: 100,
        updatedAt: 5000,
      },
      stu_other: {
        uid: 'stu_other',
        loginId: 'priya02',
        displayName: 'Priya',
        targetPost: 'ASO in MEA',
        slotNumber: 2,
        cohortId: 'ssc_cgl_vip',
        selectedTier: 'tier2',
        dailyQuestionTarget: 250,
        createdAt: 100,
        updatedAt: 5000,
      },
    },
    leaderboard: {
      stu_target: {
        uid: 'stu_target',
        displayName: 'Rahul',
        targetPost: 'Income Tax Inspector',
        cohortId: 'ssc_cgl_vip',
        totalXp: 4250,
        testsAttempted: 18,
        bestScore: 174.5,
        avgAccuracy: 89,
        totalTimeSec: 54000,
        accuracyCorrectTotal: 420,
        accuracyAttemptedTotal: 472,
        bestScorePercent: 87.25,
        bestScoreMax: 200,
        updatedAt: 5000,
      },
      stu_other: {
        uid: 'stu_other',
        displayName: 'Priya',
        targetPost: 'ASO in MEA',
        cohortId: 'ssc_cgl_vip',
        totalXp: 3100,
        testsAttempted: 12,
        bestScore: 160,
        avgAccuracy: 84,
        totalTimeSec: 32000,
        updatedAt: 5000,
      },
    },
    questions: {},
    mockTests: {},
    attempts: {
      att_target_1: {
        id: 'att_target_1',
        uid: 'stu_target',
        studentName: 'Rahul',
        testId: 'mock_001',
        testTitle: 'Mock 1',
        subjectScope: 'full',
        score: 140,
        maxScore: 200,
        accuracy: 85,
        correctCount: 72,
        wrongCount: 8,
        unattemptedCount: 20,
        totalTimeSec: 1000,
        xpEarned: 350,
      },
      att_other_1: {
        id: 'att_other_1',
        uid: 'stu_other',
        studentName: 'Priya',
        testId: 'mock_001',
        testTitle: 'Mock 1',
        subjectScope: 'full',
        score: 150,
        maxScore: 200,
        accuracy: 88,
        correctCount: 76,
        wrongCount: 4,
        unattemptedCount: 20,
        totalTimeSec: 1000,
        xpEarned: 400,
      },
    },
    attemptResponses: {
      att_target_1: {
        q1: {
          questionId: 'q1',
          selectedIndex: 1,
          isCorrect: true,
          timeSpentSec: 30,
          markedForReview: false,
        },
      },
      att_other_1: {
        q1: {
          questionId: 'q1',
          selectedIndex: 2,
          isCorrect: true,
          timeSpentSec: 25,
          markedForReview: false,
        },
      },
    },
    tasks: {},
    revisionVault: {
      stu_target: {
        q1: {
          questionId: 'q1',
          uid: 'stu_target',
          testId: 'mock_001',
          testTitle: 'Mock 1',
          subject: 'quant',
          lastSelectedIndex: 0,
          mastered: false,
        },
      },
      stu_other: {
        q2: {
          questionId: 'q2',
          uid: 'stu_other',
          testId: 'mock_001',
          testTitle: 'Mock 1',
          subject: 'english',
          lastSelectedIndex: 1,
          mastered: false,
        },
      },
    },
    xpLedger: {
      xp_target_1: {
        id: 'xp_target_1',
        uid: 'stu_target',
        studentName: 'Rahul',
        deltaXp: 350,
        reason: 'Mock Completed',
        sourceType: 'test',
        refId: 'att_target_1',
        createdBy: 'system',
        createdAt: 2000,
      },
      xp_other_1: {
        id: 'xp_other_1',
        uid: 'stu_other',
        studentName: 'Priya',
        deltaXp: 400,
        reason: 'Mock Completed',
        sourceType: 'test',
        refId: 'att_other_1',
        createdBy: 'system',
        createdAt: 2000,
      },
    },
    sessionLogs: {
      sess_target_1: {
        id: 'sess_target_1',
        uid: 'stu_target',
        displayName: 'Rahul',
        loginId: 'rahul01',
        status: 'ended',
        loginAtMs: 1000,
        lastActiveAtMs: 3600000,
        logoutAtMs: 3600000,
        activeDurationSec: 3600,
        testsCompleted: 2,
        questionsAttempted: 120,
        subjectsStudied: ['quant'],
        lastActivityTitle: 'Mock 1',
      },
      sess_other_1: {
        id: 'sess_other_1',
        uid: 'stu_other',
        displayName: 'Priya',
        loginId: 'priya02',
        status: 'ended',
        loginAtMs: 1000,
        lastActiveAtMs: 3600000,
        logoutAtMs: 3600000,
        activeDurationSec: 2400,
        testsCompleted: 1,
        questionsAttempted: 100,
        subjectsStudied: ['english'],
        lastActivityTitle: 'Mock 1',
      },
    },
    supportTickets: {
      tkt_target: {
        id: 'tkt_target',
        uid: 'stu_target',
        studentName: 'Rahul',
        loginId: 'rahul01',
        subject: 'Help',
        message: 'Test',
        status: 'open',
        createdAtMs: 2000,
        updatedAtMs: 2000,
      },
      tkt_other: {
        id: 'tkt_other',
        uid: 'stu_other',
        studentName: 'Priya',
        loginId: 'priya02',
        subject: 'Help 2',
        message: 'Test 2',
        status: 'open',
        createdAtMs: 2000,
        updatedAtMs: 2000,
      },
    },
    reportedQueries: {
      rep_target: {
        id: 'rep_target',
        uid: 'stu_target',
        studentName: 'Rahul',
        questionId: 'q1',
        issueType: 'wrong_answer',
        comment: 'Check key',
        status: 'open',
        createdAtMs: 2000,
        updatedAtMs: 2000,
      },
      rep_other: {
        id: 'rep_other',
        uid: 'stu_other',
        studentName: 'Priya',
        questionId: 'q2',
        issueType: 'typo',
        comment: 'Spelling',
        status: 'open',
        createdAtMs: 2000,
        updatedAtMs: 2000,
      },
    },
    correctedQuestions: {},
    dailyStats: {
      stu_target: {
        '2026-12-06': {
          uid: 'stu_target',
          dateKey: '2026-12-06',
          totalQuestionsAttempted: 150,
          correctAnswers: 130,
          wrongAnswers: 20,
          testsCompleted: 3,
          xpEarned: 600,
          timeSpentSec: 5400,
          updatedAtMs: 5000,
        },
      },
      stu_other: {
        '2026-12-06': {
          uid: 'stu_other',
          dateKey: '2026-12-06',
          totalQuestionsAttempted: 90,
          correctAnswers: 78,
          wrongAnswers: 12,
          testsCompleted: 2,
          xpEarned: 400,
          timeSpentSec: 3200,
          updatedAtMs: 5000,
        },
      },
    },
    permanentDailyReports: {
      '2026-12-06__stu_target': {
        id: '2026-12-06__stu_target',
        uid: 'stu_target',
        studentName: 'Rahul',
        dateKey: '2026-12-06',
        totalQuestionsAttempted: 150,
        correctAnswers: 130,
        wrongAnswers: 20,
        accuracyPercent: 86.7,
        testsCompleted: 3,
        xpEarned: 600,
        timeSpentSec: 5400,
        updatedAtMs: 5000,
      },
      '2026-12-06__stu_other': {
        id: '2026-12-06__stu_other',
        uid: 'stu_other',
        studentName: 'Priya',
        dateKey: '2026-12-06',
        totalQuestionsAttempted: 90,
        correctAnswers: 78,
        wrongAnswers: 12,
        accuracyPercent: 86.7,
        testsCompleted: 2,
        xpEarned: 400,
        timeSpentSec: 3200,
        updatedAtMs: 5000,
      },
    },
    aiUsageStats: {},
    pendingSyncOps: [
      { key: 'attempt:att_target_1', entity: 'attempt', docId: 'att_target_1', uid: 'stu_target', queuedAtMs: 1, attempts: 0 },
      { key: 'rev:stu_target::q1', entity: 'revisionItem', docId: 'stu_target::q1', queuedAtMs: 1, attempts: 0 },
      { key: 'student:stu_target', entity: 'student', docId: 'stu_target', queuedAtMs: 1, attempts: 0 },
      { key: 'attempt:att_other_1', entity: 'attempt', docId: 'att_other_1', uid: 'stu_other', queuedAtMs: 1, attempts: 0 },
    ],
    failedSyncOps: [
      {
        key: 'xp:xp_target_1',
        entity: 'xpLedger',
        docId: 'xp_target_1',
        uid: 'stu_target',
        queuedAtMs: 1,
        failedAtMs: 2,
        attempts: 3,
        errorMessage: 'timeout',
        permanent: false,
      },
      {
        key: 'xp:xp_other_1',
        entity: 'xpLedger',
        docId: 'xp_other_1',
        uid: 'stu_other',
        queuedAtMs: 1,
        failedAtMs: 2,
        attempts: 3,
        errorMessage: 'timeout',
        permanent: false,
      },
    ],
    deletedIds: {
      vipInvites: [],
      questions: [],
      tests: [],
      tasks: [],
      revisionVault: ['stu_target::q99', 'stu_other::q88'],
      correctedQuestions: [],
    },
  };
  return base as unknown as LocalFallbackDatabase;
}

test('buildFreshStudentProfilePatch and buildFreshLeaderboardPatch return clean 0/default values', () => {
  const now = 1765000000000;
  const profilePatch = buildFreshStudentProfilePatch(now);
  assert.deepEqual(profilePatch, {
    syllabusMastery: {},
    physicalChecklist: { height: false, walking: false, cycling: false },
    selectedTier: 'tier1',
    dailyQuestionTarget: 100,
    optInPaper2Jso: false,
    optInPaper3Aao: false,
    lastResetAtMs: now,
  });

  const lbPatch = buildFreshLeaderboardPatch();
  for (const value of Object.values(lbPatch)) {
    assert.equal(value, 0);
  }
});

test('purgeStudentFromLocalDbDraft wipes target student completely to 0 without affecting other students', () => {
  const db = createSampleLocalDb();
  const now = 1765000123456;
  const counts = purgeStudentFromLocalDbDraft(db, 'stu_target', now);

  assert.equal(counts.clearedAttempts, 1);
  assert.equal(counts.clearedXpEntries, 1);
  assert.equal(counts.clearedVault, 1);
  assert.equal(counts.clearedDailyStats, 1);
  assert.equal(counts.clearedPermanentReports, 1);
  assert.equal(counts.clearedSessionLogs, 1);
  assert.equal(counts.clearedSupportTickets, 1);
  assert.equal(counts.clearedReportedQueries, 1);
  assert.equal(counts.clearedPendingOps, 4);

  // Target student records are completely wiped
  assert.equal(db.attempts['att_target_1'], undefined);
  assert.equal(db.attemptResponses['att_target_1'], undefined);
  assert.equal(db.xpLedger['xp_target_1'], undefined);
  assert.equal(db.revisionVault['stu_target'], undefined);
  assert.equal(db.dailyStats?.['stu_target'], undefined);
  assert.equal(db.permanentDailyReports?.['2026-12-06__stu_target'], undefined);
  assert.equal(db.sessionLogs['sess_target_1'], undefined);
  assert.equal(db.supportTickets['tkt_target'], undefined);
  assert.equal(db.reportedQueries['rep_target'], undefined);
  assert.deepEqual(db.deletedIds.revisionVault, ['stu_other::q88']);
  assert.deepEqual(db.pendingSyncOps.map((o) => o.docId), ['att_other_1']);
  assert.deepEqual((db.failedSyncOps ?? []).map((o) => o.docId), ['xp_other_1']);

  // Target student leaderboard is 0 across every counter while preserving identity
  assert.equal(db.leaderboard['stu_target'].displayName, 'Rahul');
  assert.equal(db.leaderboard['stu_target'].totalXp, 0);
  assert.equal(db.leaderboard['stu_target'].testsAttempted, 0);
  assert.equal(db.leaderboard['stu_target'].bestScore, 0);
  assert.equal(db.leaderboard['stu_target'].avgAccuracy, 0);
  assert.equal(db.leaderboard['stu_target'].totalTimeSec, 0);
  assert.equal(db.leaderboard['stu_target'].accuracyCorrectTotal, 0);
  assert.equal(db.leaderboard['stu_target'].accuracyAttemptedTotal, 0);
  assert.equal(db.leaderboard['stu_target'].bestScorePercent, 0);
  assert.equal(db.leaderboard['stu_target'].bestScoreMax, 0);

  // Target student profile is reset to brand-new defaults while preserving login/slot/identity
  assert.equal(db.students['stu_target'].loginId, 'rahul01');
  assert.equal(db.students['stu_target'].slotNumber, 1);
  assert.deepEqual(db.students['stu_target'].syllabusMastery, {});
  assert.deepEqual(db.students['stu_target'].physicalChecklist, {
    height: false,
    walking: false,
    cycling: false,
  });
  assert.equal(db.students['stu_target'].selectedTier, 'tier1');
  assert.equal(db.students['stu_target'].dailyQuestionTarget, 100);
  assert.equal(db.students['stu_target'].optInPaper2Jso, false);
  assert.equal(db.students['stu_target'].optInPaper3Aao, false);
  assert.equal(db.students['stu_target'].lastResetAtMs, now);

  // Other student's records remain 100% untouched
  assert.ok(db.attempts['att_other_1']);
  assert.ok(db.attemptResponses['att_other_1']);
  assert.ok(db.xpLedger['xp_other_1']);
  assert.ok(db.revisionVault['stu_other']);
  assert.ok(db.dailyStats?.['stu_other']);
  assert.ok(db.permanentDailyReports?.['2026-12-06__stu_other']);
  assert.ok(db.sessionLogs['sess_other_1']);
  assert.ok(db.supportTickets['tkt_other']);
  assert.ok(db.reportedQueries['rep_other']);
  assert.equal(db.leaderboard['stu_other'].totalXp, 3100);
  assert.equal(db.students['stu_other'].selectedTier, 'tier2');
});

test('isStudentScopedStorageKey matches all per-student keys and never global or other-student keys', () => {
  const uid = 'stu_abc';
  const expectedMatch = [
    `getcgl_progress_backup_${uid}`,
    `getcgl_daily_goal_${uid}`,
    `getcgl_vocab_srs_v1_${uid}`,
    `getcgl_dest_history_v1_${uid}`,
    `getcgl_calc_drill_stats_v1_${uid}`,
    `getcgl_study_gift_v1_${uid}`,
    `getcgl_starred_revision_v1_${uid}`,
    `getcgl_mistake_tags_v1_${uid}`,
    `getcgl_rank_step_v1_${uid}`,
    `sankalp_rank_step_v1_${uid}`,
    `getcgl_popup_quiz_state_v1_${uid}`,
    `getcgl_active_exam_v1_${uid}`,
    `sankalp_active_exam_v1_${uid}`,
    `getcgl_fs_group_rooms_v1_${uid}`,
    `getcgl_exam_draft_v1_${uid}_mock_001`,
    `getcgl_exam_draft_${uid}_mock_001`,
    `sankalp_exam_draft_${uid}_mock_001`,
    `getcgl_repo_cache_v1_private-data/v1/students/${uid}/syllabus_progress.json`,
  ];

  for (const key of expectedMatch) {
    assert.equal(isStudentScopedStorageKey(key, uid), true, `Expected key to match: ${key}`);
  }

  const mustNotMatch = [
    'getcgl_theme_v1',
    'getcgl_session_v1',
    `${APPLIED_RESET_EPOCH_PREFIX}${uid}`,
    'getcgl_progress_backup_stu_other',
    'getcgl_exam_draft_v1_stu_other_mock_001',
    'getcgl_repo_cache_v1_private-data/v1/students/stu_other/syllabus_progress.json',
  ];

  for (const key of mustNotMatch) {
    assert.equal(isStudentScopedStorageKey(key, uid), false, `Expected key NOT to match: ${key}`);
  }
});

test('clearStudentBrowserState wipes per-student localStorage and in-memory caches while keeping global & other keys', async () => {
  const uid = 'stu_mem_reset';
  const storage = createMemoryStorage({
    getcgl_theme_v1: 'dark',
    [`getcgl_progress_backup_${uid}`]: '{"tests":4}',
    [`getcgl_dest_history_v1_${uid}`]: '[{"wpm":38}]',
    [`getcgl_exam_draft_v1_${uid}_mock_005`]: '{"draft":true}',
    [`getcgl_repo_cache_v1_private-data/v1/students/${uid}/syllabus_progress.json`]: '{"topics":12}',
    getcgl_dest_history_v1_stu_other: '[{"wpm":42}]',
  });

  // Populate module-level in-memory caches for this student
  rateVocabCard(uid, 'v_01', 'good');
  recordCalcDrillResult(uid, {
    correctCount: 9,
    totalCount: 10,
    durationSec: 45,
    sessionBestStreak: 6,
  });
  saveGiftPreferences(uid, {
    ...loadGiftPreferences(uid),
    nickname: 'Topper',
    dailyNote: 'Keep going!',
  });
  toggleStarredId(uid, 'formula', 'f_star_1');

  assert.ok(Object.keys(getAllVocabSrsStates(uid)).length > 0);
  assert.equal(loadCalcDrillStats(uid).sessionsCompleted, 1);
  assert.equal(loadGiftPreferences(uid).nickname, 'Topper');
  assert.equal(loadStarredIds(uid, 'formula').length, 1);

  const removed = await clearStudentBrowserState(uid, storage);
  assert.equal(removed, 4);

  // Per-student keys removed, global & other-student keys preserved
  assert.equal(storage.getItem(`getcgl_progress_backup_${uid}`), null);
  assert.equal(storage.getItem(`getcgl_dest_history_v1_${uid}`), null);
  assert.equal(storage.getItem(`getcgl_exam_draft_v1_${uid}_mock_005`), null);
  assert.equal(
    storage.getItem(`getcgl_repo_cache_v1_private-data/v1/students/${uid}/syllabus_progress.json`),
    null
  );
  assert.equal(storage.getItem('getcgl_theme_v1'), 'dark');
  assert.equal(storage.getItem('getcgl_dest_history_v1_stu_other'), '[{"wpm":42}]');

  // Module-level memory caches are back to 0/default
  assert.deepEqual(getAllVocabSrsStates(uid), {});
  assert.equal(loadCalcDrillStats(uid).sessionsCompleted, 0);
  assert.equal(loadCalcDrillStats(uid).bestStreak, 0);
  assert.equal(loadGiftPreferences(uid).nickname, '');
  assert.deepEqual(loadStarredIds(uid, 'formula'), []);
});

test('cross-device reset epoch tracking triggers once per new reset timestamp', () => {
  const storage = createMemoryStorage();
  const uid = 'stu_epoch_1';

  assert.equal(getAppliedResetEpochMs(uid, storage), 0);
  assert.equal(shouldApplyRemoteAccountReset(uid, undefined, storage), false);
  assert.equal(shouldApplyRemoteAccountReset(uid, 0, storage), false);

  // Admin resets at t=1000
  assert.equal(shouldApplyRemoteAccountReset(uid, 1000, storage), true);
  setAppliedResetEpochMs(uid, 1000, storage);
  assert.equal(getAppliedResetEpochMs(uid, storage), 1000);

  // Same or older reset epoch should not re-trigger
  assert.equal(shouldApplyRemoteAccountReset(uid, 1000, storage), false);
  assert.equal(shouldApplyRemoteAccountReset(uid, 900, storage), false);

  // Second Admin reset at t=2000 triggers again
  assert.equal(shouldApplyRemoteAccountReset(uid, 2000, storage), true);
});
