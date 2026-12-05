import assert from 'node:assert/strict';
import test from 'node:test';
import type { MockTestDoc, QuestionDoc, ReportedQueryDoc } from '../types/exam';
import {
  buildCompletedAttemptTimestampMap,
  findExistingOpenReportForQuestion,
  isLoginIdCanonicalMatch,
  isSessionValidForCredentialEpoch,
  MAX_EXAM_DRAFT_AGE_MS,
  MAX_REPO_CACHE_AGE_MS,
  partitionReportsByStatus,
  planDuplicateQuestionCleanup,
  planLocalStorageHardCleanup,
  pruneObsoleteTombstones,
  shouldHardDeleteGroupRoom,
  stripObsoleteCredentialFields,
} from './dataReplacementPolicy';

test('stripObsoleteCredentialFields physically removes legacy plaintext passwords, history, and old login aliases', () => {
  const cleaned = stripObsoleteCredentialFields({
    id: 'damini_01',
    loginId: 'damini_new',
    passwordHash: 'v1:salt:hash',
    currentPassword: 'leaked_plaintext_password',
    passwordHistory: ['old_hash_1'],
    previousLoginIds: ['damini_old'],
    oldLoginId: 'damini_old',
    active: true,
  });

  assert.equal(cleaned.loginId, 'damini_new');
  assert.equal(cleaned.passwordHash, 'v1:salt:hash');
  assert.equal('currentPassword' in cleaned, false);
  assert.equal('passwordHistory' in cleaned, false);
  assert.equal('previousLoginIds' in cleaned, false);
  assert.equal('oldLoginId' in cleaned, false);
});

test('isSessionValidForCredentialEpoch invalidates sessions issued before password reset or loginId change', () => {
  assert.equal(
    isSessionValidForCredentialEpoch({
      sessionIssuedAtMs: 1_000_000,
      credentialUpdatedAtMs: 1_005_000,
    }),
    false
  );
  assert.equal(
    isSessionValidForCredentialEpoch({
      sessionIssuedAtMs: null,
      credentialUpdatedAtMs: 1_005_000,
    }),
    false
  );
  assert.equal(
    isSessionValidForCredentialEpoch({
      sessionIssuedAtMs: 1_005_000,
      credentialUpdatedAtMs: 1_005_000,
    }),
    true
  );
  assert.equal(
    isSessionValidForCredentialEpoch({
      sessionIssuedAtMs: 1_010_000,
      credentialUpdatedAtMs: 1_005_000,
    }),
    true
  );
});

test('isLoginIdCanonicalMatch rejects sessions bound to a replaced Login ID', () => {
  assert.equal(isLoginIdCanonicalMatch('damini_old', 'damini_new'), false);
  assert.equal(isLoginIdCanonicalMatch('Damini_New', 'damini_new'), true);
});

test('planDuplicateQuestionCleanup preserves canonical question, remaps test references, and marks duplicates for hard deletion', () => {
  const q1: QuestionDoc = {
    id: 'starter_q1',
    subject: 'quant',
    topic: 'Percentage',
    difficulty: 'easy',
    source: 'starter',
    questionEn: 'What is 20% of 150?',
    optionsEn: ['20', '25', '30', '35'],
    correctIndex: 2,
    createdBy: 'admin',
  };
  const q2: QuestionDoc = {
    id: 'custom_q_canonical',
    subject: 'quant',
    topic: 'Percentage',
    difficulty: 'easy',
    source: 'manual',
    questionEn: 'What is 20% of 150? ',
    optionsEn: ['20', '25', '30', '35'],
    correctIndex: 2,
    explanationEn: '20% of 150 = 30',
    createdBy: 'admin',
  };
  const q3: QuestionDoc = {
    id: 'unique_q3',
    subject: 'ga',
    topic: 'Polity',
    difficulty: 'medium',
    source: 'manual',
    questionEn: 'Article 14 deals with?',
    optionsEn: ['Equality', 'Liberty', 'Property', 'Religion'],
    correctIndex: 0,
    createdBy: 'admin',
  };

  const mockTest: MockTestDoc = {
    id: 'test_1',
    title: 'Quant Sprint',
    subjectScope: 'quant',
    durationMinutes: 15,
    questionIds: ['starter_q1', 'unique_q3', 'custom_q_canonical'],
    questionCount: 3,
    positiveMarks: 2,
    negativeMarks: 0.5,
    published: true,
    createdBy: 'admin',
  };

  const plan = planDuplicateQuestionCleanup({
    questions: [q1, q2, q3],
    tests: [mockTest],
    starterQuestionIds: new Set(['starter_q1']),
  });

  assert.equal(plan.duplicateGroupCount, 1);
  assert.deepEqual(plan.duplicateQuestionIdsToDelete, ['starter_q1']);
  assert.equal(plan.canonicalIdByDuplicateId.starter_q1, 'custom_q_canonical');
  assert.equal(plan.updatedTests.length, 1);
  assert.deepEqual(plan.updatedTests[0].nextQuestionIds, ['custom_q_canonical', 'unique_q3']);
});

test('shouldHardDeleteGroupRoom purges cancelled/expired empty rooms while preserving completed rooms with results', () => {
  const now = 2_000_000;
  assert.equal(
    shouldHardDeleteGroupRoom({ status: 'cancelled', expiresAtMs: now + 60_000, results: {} }, now),
    true
  );
  assert.equal(
    shouldHardDeleteGroupRoom({ status: 'waiting', expiresAtMs: now - 1_000, results: {} }, now),
    true
  );
  assert.equal(
    shouldHardDeleteGroupRoom({ status: 'completed', expiresAtMs: now - 1_000, results: {} }, now),
    false
  );
  assert.equal(
    shouldHardDeleteGroupRoom(
      {
        status: 'expired',
        expiresAtMs: now - 1_000,
        results: {
          damini_01: {
            uid: 'damini_01',
            displayName: 'Damini',
            score: 18,
            maxScore: 20,
            accuracy: 90,
            correctCount: 9,
            wrongCount: 0,
            skippedCount: 1,
            totalTimeSec: 120,
            rank: 1,
            tied: false,
            sectionStats: {},
            topicBreakdown: {},
            completionStatus: 'submitted',
            submittedAtMs: now - 2_000,
          },
        },
      },
      now
    ),
    false
  );
});

test('planLocalStorageHardCleanup purges legacy drafts, removed devstudio keys, past daily markers, and expired caches while preserving permanent storage', () => {
  const now = 10_000_000_000;
  const completedMap = buildCompletedAttemptTimestampMap([
    {
      id: 'att_1',
      uid: 'damini_01',
      studentName: 'Damini',
      testId: 'test_done',
      testTitle: 'Done Mock',
      subjectScope: 'full',
      score: 120,
      maxScore: 200,
      accuracy: 80,
      correctCount: 65,
      wrongCount: 20,
      skippedCount: 15,
      totalTimeSec: 3000,
      xpEarned: 150,
      sectionStats: {
        quant: { correct: 15, wrong: 5, skipped: 5, timeSec: 900 },
        reasoning: { correct: 20, wrong: 5, skipped: 0, timeSec: 700 },
        english: { correct: 20, wrong: 5, skipped: 0, timeSec: 700 },
        ga: { correct: 10, wrong: 5, skipped: 10, timeSec: 700 },
      },
      createdAt: now - 10_000,
    },
  ]);

  const plan = planLocalStorageHardCleanup({
    todayDateKey: '2026-11-20',
    nowMs: now,
    validTestIds: new Set(['test_active', 'test_done']),
    completedTestTimestampsByUid: completedMap,
    entries: [
      { key: 'getcgl_local_db_v1', value: '{}' },
      { key: 'sankalp_exam_draft_u1_t1', value: '{}' },
      { key: 'getcgl_devstudio_workspace_v1', value: '{}' },
      { key: 'getcgl_daily_suite_done_2026-11-19', value: '1' },
      { key: 'getcgl_daily_suite_done_2026-11-20', value: '1' },
      {
        key: 'getcgl_repo_cache_v1_stale',
        value: JSON.stringify({ cachedAtMs: now - MAX_REPO_CACHE_AGE_MS - 1_000 }),
      },
      {
        key: 'getcgl_repo_cache_v1_fresh',
        value: JSON.stringify({ cachedAtMs: now - 1_000 }),
      },
      {
        key: 'getcgl_repo_cache_v1_fresh_updated_at',
        value: JSON.stringify({ updatedAtMs: now - 1_000 }),
      },
      {
        key: 'getcgl_exam_draft_v1_damini_01_test_done',
        value: JSON.stringify({ uid: 'damini_01', testId: 'test_done', updatedAtMs: now - 50_000 }),
      },
      {
        key: 'getcgl_exam_draft_v1_damini_01_test_expired',
        value: JSON.stringify({
          uid: 'damini_01',
          testId: 'test_active',
          updatedAtMs: now - MAX_EXAM_DRAFT_AGE_MS - 5_000,
        }),
      },
      {
        key: 'getcgl_exam_draft_v1_damini_01_test_active',
        value: JSON.stringify({ uid: 'damini_01', testId: 'test_active', updatedAtMs: now - 5_000 }),
      },
    ],
  });

  assert.equal(plan.keysToDelete.includes('getcgl_local_db_v1'), false);
  assert.equal(plan.keysToDelete.includes('getcgl_daily_suite_done_2026-11-20'), false);
  assert.equal(plan.keysToDelete.includes('getcgl_repo_cache_v1_fresh'), false);
  assert.equal(plan.keysToDelete.includes('getcgl_repo_cache_v1_fresh_updated_at'), false);
  assert.equal(plan.keysToDelete.includes('getcgl_exam_draft_v1_damini_01_test_active'), false);

  assert.equal(plan.keysToDelete.includes('sankalp_exam_draft_u1_t1'), true);
  assert.equal(plan.keysToDelete.includes('getcgl_devstudio_workspace_v1'), true);
  assert.equal(plan.keysToDelete.includes('getcgl_daily_suite_done_2026-11-19'), true);
  assert.equal(plan.keysToDelete.includes('getcgl_repo_cache_v1_stale'), true);
  assert.equal(plan.keysToDelete.includes('getcgl_exam_draft_v1_damini_01_test_done'), true);
  assert.equal(plan.keysToDelete.includes('getcgl_exam_draft_v1_damini_01_test_expired'), true);
});

test('pruneObsoleteTombstones retains only starter or pending-delete tombstones', () => {
  const kept = pruneObsoleteTombstones({
    deletedIds: ['starter_q1', 'custom_deleted_1', 'pending_del_2'],
    starterIds: new Set(['starter_q1']),
    pendingDeleteIds: new Set(['pending_del_2']),
  });
  assert.deepEqual(kept, ['starter_q1', 'pending_del_2']);
});

test('report deduplication and pending/completed partitioning work cleanly', () => {
  const sampleSnap: ReportedQueryDoc['questionSnapshot'] = {
    subject: 'quant',
    topic: 'Percentage',
    difficulty: 'easy',
    questionEn: 'Sample question?',
    optionsEn: ['A', 'B', 'C', 'D'],
    correctIndex: 0,
  };
  const reports: ReportedQueryDoc[] = [
    {
      id: 'rep_1',
      uid: 'damini_01',
      loginId: 'damini',
      studentName: 'Damini',
      questionId: 'q_10',
      sourceContext: 'Review',
      reason: 'Wrong option',
      questionSnapshot: sampleSnap,
      status: 'open',
      createdAtMs: 1000,
      resolvedAtMs: 0,
    },
    {
      id: 'rep_2',
      uid: 'damini_01',
      loginId: 'damini',
      studentName: 'Damini',
      questionId: 'q_11',
      sourceContext: 'Review',
      reason: 'Typo',
      questionSnapshot: sampleSnap,
      status: 'resolved',
      createdAtMs: 900,
      resolvedAtMs: 2000,
    },
  ];

  assert.equal(findExistingOpenReportForQuestion(reports, 'damini_01', 'q_10')?.id, 'rep_1');
  assert.equal(findExistingOpenReportForQuestion(reports, 'damini_01', 'q_11'), null);

  const { pending, completed } = partitionReportsByStatus(reports);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].id, 'rep_1');
  assert.equal(completed.length, 1);
  assert.equal(completed[0].id, 'rep_2');
});
