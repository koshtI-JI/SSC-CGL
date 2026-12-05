import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildReviewModeRows,
  buildTestHistoryEntries,
  classifyAttemptCategory,
  deriveTopicLabelFromAttempt,
  filterReviewModeRows,
  filterTestHistoryEntries,
  summarizeReviewCounts,
} from './revisionHistory';
import type { MockTestDoc, QuestionDoc, TestAttemptDoc } from '../types/exam';

const sampleTests: MockTestDoc[] = [
  {
    id: 'test_full_1',
    title: 'Tier-I Full Mock #1',
    subjectScope: 'full',
    durationMinutes: 60,
    positiveMarks: 2,
    negativeMarks: 0.5,
    questionIds: ['q1', 'q2', 'q3'],
    questionCount: 3,
    published: true,
    createdBy: 'admin',
  },
  {
    id: 'prac_u1_geom',
    title: 'Geometry Smart Test (10 Qs)',
    subjectScope: 'quant',
    topicTag: 'Geometry',
    durationMinutes: 15,
    positiveMarks: 2,
    negativeMarks: 0.5,
    questionIds: ['q1', 'q2'],
    questionCount: 2,
    published: false,
    createdBy: 'u1',
  },
];

const sampleAttempts: TestAttemptDoc[] = [
  {
    id: 'att_old',
    uid: 'u1',
    studentName: 'Aarav',
    testId: 'test_full_1',
    testTitle: 'Tier-I Full Mock #1',
    subjectScope: 'full',
    score: 142.5,
    maxScore: 200,
    accuracy: 81.5,
    correctCount: 74,
    wrongCount: 11,
    skippedCount: 15,
    totalTimeSec: 3200,
    xpEarned: 190,
    sectionStats: {},
    createdAt: { toMillis: () => 1700000000000 },
  },
  {
    id: 'att_new_custom',
    uid: 'u1',
    studentName: 'Aarav',
    testId: 'prac_u1_geom',
    testTitle: 'Geometry Smart Test (10 Qs)',
    subjectScope: 'quant',
    topicTag: 'Geometry',
    score: 16,
    maxScore: 20,
    accuracy: 90,
    correctCount: 8,
    wrongCount: 1,
    skippedCount: 1,
    totalTimeSec: 420,
    xpEarned: 45,
    sectionStats: {},
    createdAt: { toMillis: () => 1700500000000 },
  },
];

const sampleQuestions: QuestionDoc[] = [
  {
    id: 'q1',
    subject: 'quant',
    topic: 'Geometry',
    difficulty: 'medium',
    source: 'Gemini SSC Generator',
    questionEn: 'Sum of interior angles of a triangle?',
    optionsEn: ['90°', '180°', '270°', '360°'],
    correctIndex: 1,
    explanationEn: 'Angle sum property of triangle is 180 degrees.',
    createdBy: 'u1',
  },
  {
    id: 'q2',
    subject: 'quant',
    topic: 'Geometry',
    difficulty: 'medium',
    source: 'Gemini SSC Generator',
    questionEn: 'Angle in a semicircle is?',
    optionsEn: ['45°', '60°', '90°', '120°'],
    correctIndex: 2,
    explanationEn: 'Thales theorem states angle inscribed in a semicircle is 90°.',
    createdBy: 'u1',
  },
  {
    id: 'q3',
    subject: 'english',
    topic: 'Cloze Test',
    difficulty: 'easy',
    source: 'PYQ',
    questionEn: 'Choose antonym of Abate.',
    optionsEn: ['Subside', 'Intensify', 'Lessen', 'Fade'],
    correctIndex: 1,
    explanationEn: 'Abate means reduce; intensify means increase.',
    createdBy: 'admin',
  },
];

test('buildTestHistoryEntries preserves all attempts newest-first and derives topics cleanly', () => {
  const entries = buildTestHistoryEntries(sampleAttempts, sampleTests);
  assert.equal(entries.length, 2);
  assert.equal(entries[0].attempt.id, 'att_new_custom');
  assert.equal(entries[0].category, 'custom_topic');
  assert.equal(entries[0].topicLabel, 'Geometry');
  assert.equal(entries[0].score, 16);
  assert.equal(entries[0].accuracy, 90);
  assert.deepEqual(entries[0].questionIds, ['q1', 'q2']);

  assert.equal(entries[1].attempt.id, 'att_old');
  assert.equal(entries[1].category, 'full');
  assert.equal(entries[1].topicLabel, 'Tier-I Full Mock');
});

test('deriveTopicLabelFromAttempt falls back cleanly when topicTag is absent on older attempts', () => {
  const legacyAttempt: TestAttemptDoc = {
    ...sampleAttempts[1],
    topicTag: undefined,
    testTitle: 'Active & Passive Voice Smart Test (15 Qs)',
  };
  assert.equal(deriveTopicLabelFromAttempt(legacyAttempt), 'Active & Passive Voice');
  assert.equal(classifyAttemptCategory(legacyAttempt), 'custom_topic');
});

test('filterTestHistoryEntries filters by category and search query', () => {
  const entries = buildTestHistoryEntries(sampleAttempts, sampleTests);
  assert.equal(filterTestHistoryEntries(entries, { category: 'custom_topic' }).length, 1);
  assert.equal(filterTestHistoryEntries(entries, { category: 'full' }).length, 1);
  assert.equal(filterTestHistoryEntries(entries, { searchQuery: 'geom' }).length, 1);
  assert.equal(filterTestHistoryEntries(entries, { searchQuery: 'nonexistent' }).length, 0);
});

test('buildReviewModeRows pairs questions with selected options, status, and filter counts', () => {
  const rows = buildReviewModeRows(sampleQuestions, {
    q1: { selectedIndex: 1, timeSpentSec: 22, markedForReview: false },
    q2: { selectedIndex: 0, timeSpentSec: 30, markedForReview: true },
    q3: { selectedIndex: -1, timeSpentSec: 5, markedForReview: false },
  });

  assert.equal(rows.length, 3);
  assert.equal(rows[0].status, 'correct');
  assert.equal(rows[0].selectedIndex, 1);
  assert.equal(rows[0].correctIndex, 1);

  assert.equal(rows[1].status, 'wrong');
  assert.equal(rows[1].selectedIndex, 0);
  assert.equal(rows[1].correctIndex, 2);
  assert.equal(rows[1].markedForReview, true);

  assert.equal(rows[2].status, 'unanswered');
  assert.equal(rows[2].selectedIndex, -1);

  const counts = summarizeReviewCounts(rows);
  assert.deepEqual(counts, { all: 3, correct: 1, wrong: 1, unanswered: 1 });

  assert.equal(filterReviewModeRows(rows, 'wrong').length, 1);
  assert.equal(filterReviewModeRows(rows, 'correct').length, 1);
  assert.equal(filterReviewModeRows(rows, 'unanswered').length, 1);
});

test('classifyAttemptAssessmentKind distinguishes prac_ tests by explicit assessmentType and preserves legacy fallback', () => {
  const adaptive: TestAttemptDoc = {
    ...sampleAttempts[1],
    id: 'att_adapt',
    testId: 'prac_u1_adapt',
    testTitle: 'Smart Mixed Practice (15 Qs)',
    subjectScope: 'full',
    topicTag: undefined,
    assessmentType: 'adaptive_drill',
    maxScore: 30,
  };
  const booster: TestAttemptDoc = {
    ...sampleAttempts[1],
    id: 'att_boost',
    testId: 'prac_u1_boost',
    testTitle: 'Quant Focus Booster (15 Qs)',
    subjectScope: 'quant',
    topicTag: undefined,
    assessmentType: 'focus_booster',
    maxScore: 30,
  };
  const revision: TestAttemptDoc = {
    ...sampleAttempts[1],
    id: 'att_rev',
    testId: 'prac_u1_rev',
    testTitle: 'Completed Tests Revision (20 Qs)',
    subjectScope: 'full',
    topicTag: undefined,
    assessmentType: 'revision_test',
    maxScore: 40,
  };
  const tier2: TestAttemptDoc = {
    ...sampleAttempts[0],
    id: 'att_tier2',
    testId: 'prac_u1_tier2',
    testTitle: 'SSC CGL Tier-II Paper-I Full Mock',
    assessmentType: 'tier2_full_mock',
    maxScore: 300,
  };
  const dest: TestAttemptDoc = {
    ...sampleAttempts[1],
    id: 'att_dest',
    testId: 'dest_passage_1',
    testTitle: 'DEST Typing Drill',
    subjectScope: 'english',
    topicTag: undefined,
    assessmentType: 'dest',
  };
  const computer: TestAttemptDoc = {
    ...sampleAttempts[1],
    id: 'att_ck',
    testId: 'ck_module_1',
    testTitle: 'Computer Knowledge Module',
    subjectScope: 'ga',
    topicTag: undefined,
    assessmentType: 'computer_knowledge',
  };

  assert.equal(classifyAttemptCategory(adaptive), 'custom_topic');
  assert.equal(classifyAttemptCategory(booster), 'custom_topic');
  assert.equal(classifyAttemptCategory(revision), 'custom_topic');
  assert.equal(classifyAttemptCategory(tier2), 'full');
  assert.equal(classifyAttemptCategory(dest), 'sectional');
  assert.equal(classifyAttemptCategory(computer), 'sectional');

  const entries = buildTestHistoryEntries(
    [adaptive, booster, revision, tier2, dest, computer],
    []
  );
  const byId = new Map(entries.map((e) => [e.attempt.id, e]));
  assert.equal(byId.get('att_adapt')?.assessmentKind, 'adaptive_drill');
  assert.equal(byId.get('att_boost')?.assessmentKind, 'focus_booster');
  assert.equal(byId.get('att_rev')?.assessmentKind, 'revision_test');
  assert.equal(byId.get('att_tier2')?.assessmentKind, 'tier2_full_mock');
  assert.equal(byId.get('att_dest')?.assessmentKind, 'dest');
  assert.equal(byId.get('att_ck')?.assessmentKind, 'computer_knowledge');

  assert.equal(
    filterTestHistoryEntries(entries, { assessmentKind: 'focus_booster' }).length,
    1
  );
  assert.equal(
    filterTestHistoryEntries(entries, { assessmentKind: 'adaptive_drill' }).length,
    1
  );
});

test('buildTestHistoryEntries normalizes scorePercent across different maxScore scales and marks best attempt accurately', () => {
  const highPercentSmallerMax: TestAttemptDoc = {
    ...sampleAttempts[1],
    id: 'att_high_pct',
    testId: 'same_mock_v2',
    testTitle: 'Custom Revision Set',
    score: 18,
    maxScore: 20, // 90%
    accuracy: 90,
    correctCount: 9,
    wrongCount: 0,
    skippedCount: 1,
    assessmentType: 'revision_test',
    createdAt: 1700600000000,
  };
  const higherRawLowerPercent: TestAttemptDoc = {
    ...sampleAttempts[1],
    id: 'att_high_raw',
    testId: 'same_mock_v2',
    testTitle: 'Custom Revision Set',
    score: 30,
    maxScore: 50, // 60%
    accuracy: 70,
    correctCount: 16,
    wrongCount: 4,
    skippedCount: 5,
    assessmentType: 'revision_test',
    createdAt: 1700700000000,
  };

  const entries = buildTestHistoryEntries([highPercentSmallerMax, higherRawLowerPercent], []);
  const best = entries.find((e) => e.attempt.id === 'att_high_pct');
  const lowerPct = entries.find((e) => e.attempt.id === 'att_high_raw');

  assert.equal(best?.scorePercent, 90);
  assert.equal(lowerPct?.scorePercent, 60);
  assert.equal(best?.isBestForTest, true);
  assert.equal(lowerPct?.isBestForTest, false);
});

test('summarizeHistoryByAssessmentKind computes weighted accuracy from correct/attempted totals', async () => {
  const { summarizeHistoryByAssessmentKind } = await import('./revisionHistory');
  const att1: TestAttemptDoc = {
    ...sampleAttempts[1],
    id: 'w1',
    testId: 'prac_b1',
    assessmentType: 'focus_booster',
    score: 20,
    maxScore: 20,
    accuracy: 100,
    correctCount: 10,
    wrongCount: 0,
    skippedCount: 0,
  };
  const att2: TestAttemptDoc = {
    ...sampleAttempts[1],
    id: 'w2',
    testId: 'prac_b2',
    assessmentType: 'focus_booster',
    score: 10,
    maxScore: 40,
    accuracy: 33.3,
    correctCount: 10,
    wrongCount: 20,
    skippedCount: 0,
  };
  const entries = buildTestHistoryEntries([att1, att2], []);
  const summaries = summarizeHistoryByAssessmentKind(entries);
  assert.equal(summaries.length, 1);
  assert.equal(summaries[0].kind, 'focus_booster');
  // Weighted: (10 + 10) / (10 + 30) = 20 / 40 = 50% (NOT unweighted (100+33.3)/2 = 66.7%)
  assert.equal(summaries[0].weightedAccuracy, 50);
  // Normalized avg score percent: (100% + 25%) / 2 = 62.5%
  assert.equal(summaries[0].avgScorePercent, 62.5);
});

