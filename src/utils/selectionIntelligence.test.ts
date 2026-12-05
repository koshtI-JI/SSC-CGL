import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDreamPostGapReport,
  computeWeaknessCurePlan,
} from './selectionIntelligence';
import type { AspirantCoachSummary } from './studyCoach';
import type { QuestionDoc, RevisionItemDoc, TestAttemptDoc } from '../types/exam';

const MOCK_COACH: AspirantCoachSummary = {
  streak: { currentStreakDays: 3, bestStreakDays: 5, activeToday: true, totalActiveDays: 5 },
  dailyGoal: { solvedToday: 30, goal: 50, percent: 60, goalMet: false },
  subjectBreakdown: [
    { subject: 'quant', label: 'Quant', attempted: 25, correct: 15, accuracy: 60 },
    { subject: 'reasoning', label: 'Reasoning', attempted: 25, correct: 22, accuracy: 88 },
    { subject: 'english', label: 'English', attempted: 25, correct: 18, accuracy: 72 },
    { subject: 'ga', label: 'GA', attempted: 25, correct: 12, accuracy: 48 },
  ],
  strongestSubject: { subject: 'reasoning', label: 'Reasoning', attempted: 25, correct: 22, accuracy: 88 },
  focusSubject: { subject: 'ga', label: 'GA', attempted: 25, correct: 12, accuracy: 48 },
  accuracyTrendDelta: 4,
  recentFullMockAvg200: 140,
  headline: 'Steady momentum',
  encouragement: 'Keep going',
  actionTip: 'Focus GA & Quant',
};

const SAMPLE_ATTEMPTS: TestAttemptDoc[] = [
  {
    id: 'a1',
    uid: 'u1',
    studentName: 'Damini',
    testId: 't1',
    testTitle: 'Tier-I Full Mock',
    subjectScope: 'full',
    score: 140,
    maxScore: 200,
    accuracy: 70,
    correctCount: 74,
    wrongCount: 16,
    skippedCount: 10,
    totalTimeSec: 3600,
    xpEarned: 150,
    sectionStats: {
      quant: { correct: 15, wrong: 6, skipped: 4, timeSec: 1500 },
      reasoning: { correct: 22, wrong: 2, skipped: 1, timeSec: 900 },
      english: { correct: 18, wrong: 4, skipped: 3, timeSec: 780 },
      ga: { correct: 12, wrong: 4, skipped: 9, timeSec: 420 },
    },
  },
];

test('computeDreamPostGapReport calculates exact Dream Post gap, subject gain allocation & pace status', () => {
  const report = computeDreamPostGapReport({
    targetPost: 'ASO in MEA',
    attempts: SAMPLE_ATTEMPTS,
    coach: MOCK_COACH,
  });

  assert.equal(report.postLabel, 'ASO in MEA');
  assert.equal(report.cutoff200, 162);
  assert.equal(report.currentScore200, 140);
  assert.equal(report.gapMarks, 22);
  assert.equal(report.isClearing, false);

  const totalAllocated = report.subjectGains.reduce((s, g) => s + g.recommendedGainMarks, 0);
  assert.ok(totalAllocated >= 21 && totalAllocated <= 23);

  const quantPace = report.sectionalPace.find((p) => p.subject === 'quant');
  assert.equal(quantPace?.actualMinutes25Q, 25);
  assert.equal(quantPace?.status, 'over_budget');

  const reasPace = report.sectionalPace.find((p) => p.subject === 'reasoning');
  assert.equal(reasPace?.actualMinutes25Q, 15);
  assert.equal(reasPace?.status, 'on_pace');
});

test('computeWeaknessCurePlan prioritizes top mark-leaking topics from Revision Vault', () => {
  const questions: QuestionDoc[] = [
    {
      id: 'q1',
      subject: 'quant',
      topic: 'Trigonometry',
      difficulty: 'medium',
      source: 'bank',
      questionEn: 'Find sin 30',
      optionsEn: ['1/2', '1', '0', '2'],
      correctIndex: 0,
      createdBy: 'admin',
    },
    {
      id: 'q2',
      subject: 'ga',
      topic: 'Polity & Constitution',
      difficulty: 'medium',
      source: 'bank',
      questionEn: 'Article 32',
      optionsEn: ['Writs', 'Taxes', 'Loans', 'Defence'],
      correctIndex: 0,
      createdBy: 'admin',
    },
  ];
  const vault: RevisionItemDoc[] = [
    { id: 'r1', uid: 'u1', questionId: 'q1', testId: 't1', testTitle: 'T1', subject: 'quant', lastSelectedIndex: 1, mastered: false },
    { id: 'r2', uid: 'u1', questionId: 'q1', testId: 't2', testTitle: 'T2', subject: 'quant', lastSelectedIndex: 2, mastered: false },
    { id: 'r3', uid: 'u1', questionId: 'q2', testId: 't1', testTitle: 'T1', subject: 'ga', lastSelectedIndex: -1, mastered: false },
    { id: 'r4', uid: 'u1', questionId: 'q2', testId: 't2', testTitle: 'T2', subject: 'ga', lastSelectedIndex: 1, mastered: true },
  ];

  const plan = computeWeaknessCurePlan({
    attempts: SAMPLE_ATTEMPTS,
    revisionItems: vault,
    questions,
  });

  assert.equal(plan.length, 2);
  assert.equal(plan[0].topic, 'Trigonometry');
  assert.equal(plan[0].missCount, 2);
  assert.equal(plan[0].estMarksLost, 5);
  assert.equal(plan[0].diagnosis, 'Negative-Mark Leakage');
  assert.equal(plan[1].topic, 'Polity & Constitution');
  assert.equal(plan[1].missCount, 1);
});
