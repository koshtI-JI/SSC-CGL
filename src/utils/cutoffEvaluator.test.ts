import assert from 'node:assert/strict';
import test from 'node:test';
import type { CutoffBenchmarkConfig } from '../types/exam';
import {
  evaluateAttemptBenchmark,
  getAssessmentKindLabel,
  resolveAssessmentKind,
} from './cutoffEvaluator';

const SAMPLE_BENCHMARKS: CutoffBenchmarkConfig[] = [
  {
    id: 'off_2024_t1_ur',
    examCycle: 'SSC CGL 2024',
    tier: 'tier1',
    category: 'UR',
    postGroup: 'All Other Posts (List-III)',
    isOfficial: true,
    maxScore: 200,
    cutoffMarks: 153.18,
    sourceLabel: 'SSC Official Tier-I Notice',
    verifiedAt: '2025-01-10',
  },
  {
    id: 'off_2024_t1_obc',
    examCycle: 'SSC CGL 2024',
    tier: 'tier1',
    category: 'OBC',
    postGroup: 'All Other Posts (List-III)',
    isOfficial: true,
    maxScore: 200,
    cutoffMarks: 146.26,
    sourceLabel: 'SSC Official Tier-I Notice',
    verifiedAt: '2025-01-10',
  },
  {
    id: 'prac_2024_t2_ur',
    examCycle: 'SSC CGL 2024',
    tier: 'tier2',
    category: 'UR',
    postGroup: 'Paper-I Practice Target',
    isOfficial: false,
    maxScore: 390,
    cutoffMarks: 310,
    sourceLabel: 'Internal Cohort Benchmark',
    verifiedAt: '',
  },
];

test('Milestone 2: full Tier-I mock matches configured official cutoff only on exact tier, category, cycle, and maxScore', () => {
  const match = evaluateAttemptBenchmark({
    score: 160,
    maxScore: 200,
    accuracy: 85,
    isComplete: true,
    assessmentType: 'tier1_full_mock',
    examTier: 'tier1',
    examCycle: 'SSC CGL 2024',
    category: 'UR',
    benchmarks: SAMPLE_BENCHMARKS,
    allowDreamPostFallback: false,
  });
  assert.equal(match.mode, 'official_benchmark');
  assert.equal(match.isOfficialCutoffMatch, true);
  assert.equal(match.isAboveBenchmark, true);
  assert.ok(match.detailMessage.includes('configured official cutoff benchmark'));
  assert.ok(match.detailMessage.includes('SSC CGL 2024'));
  assert.ok(match.detailMessage.includes('UR'));

  // Wrong category (EWS not configured) must NOT match UR/OBC
  const wrongCategory = evaluateAttemptBenchmark({
    score: 160,
    maxScore: 200,
    accuracy: 85,
    isComplete: true,
    assessmentType: 'tier1_full_mock',
    examCycle: 'SSC CGL 2024',
    category: 'EWS',
    benchmarks: SAMPLE_BENCHMARKS,
    allowDreamPostFallback: false,
  });
  assert.equal(wrongCategory.mode, 'no_benchmark');
  assert.equal(wrongCategory.isOfficialCutoffMatch, false);
  assert.equal(wrongCategory.isAboveBenchmark, null);

  // Wrong exam cycle must NOT match
  const wrongYear = evaluateAttemptBenchmark({
    score: 160,
    maxScore: 200,
    accuracy: 85,
    isComplete: true,
    assessmentType: 'tier1_full_mock',
    examCycle: 'SSC CGL 2023',
    category: 'UR',
    benchmarks: SAMPLE_BENCHMARKS,
    allowDreamPostFallback: false,
  });
  assert.equal(wrongYear.mode, 'no_benchmark');
  assert.equal(wrongYear.isOfficialCutoffMatch, false);

  // Wrong tier (Tier-II against Tier-I official record) must NOT match official Tier-I
  const tier2Practice = evaluateAttemptBenchmark({
    score: 320,
    maxScore: 390,
    accuracy: 82,
    isComplete: true,
    assessmentType: 'tier2_full_mock',
    examCycle: 'SSC CGL 2024',
    category: 'UR',
    benchmarks: SAMPLE_BENCHMARKS,
    allowDreamPostFallback: false,
  });
  assert.equal(tier2Practice.mode, 'practice_benchmark');
  assert.equal(tier2Practice.isOfficialCutoffMatch, false);
  assert.ok(tier2Practice.benchmarkTitle.includes('Practice Benchmark'));
  assert.equal(/official cutoff/i.test(tier2Practice.statusBadge), false);
});

test('Milestone 2: sectional, smart_topic, adaptive_drill, focus_booster, revision_test, custom_practice, dest, computer_knowledge NEVER show official SSC cutoff cleared', () => {
  const nonFullKinds = [
    'sectional',
    'smart_topic',
    'adaptive_drill',
    'focus_booster',
    'revision_test',
    'custom_practice',
    'dest',
    'computer_knowledge',
  ] as const;

  for (const kind of nonFullKinds) {
    const res = evaluateAttemptBenchmark({
      score: 28,
      maxScore: 30,
      accuracy: 93.3,
      isComplete: true,
      assessmentType: kind,
      subjectScope: kind === 'sectional' ? 'quant' : 'ga',
      topicTag: 'History',
      questionCount: 15,
      targetPost: 'ASO in MEA',
      examCycle: 'SSC CGL 2024',
      category: 'UR',
      benchmarks: SAMPLE_BENCHMARKS,
    });
    assert.equal(res.mode, 'assessment_progress');
    assert.equal(res.isOfficialCutoffMatch, false);
    assert.equal(res.isAboveBenchmark, null);
    assert.equal(/qualified|cleared/i.test(res.statusBadge), false);
    assert.equal(getAssessmentKindLabel(kind).length > 0, true);
  }
});

test('Milestone 2: unverified official flag without verifiedAt cannot masquerade as official cutoff', async () => {
  const { normalizeCutoffBenchmarks } = await import('./platformConfig');
  const normalized = normalizeCutoffBenchmarks([
    {
      id: 'unverified_1',
      examCycle: 'SSC CGL 2025',
      tier: 'tier1',
      category: 'UR',
      postGroup: 'Test',
      isOfficial: true,
      maxScore: 200,
      cutoffMarks: 155,
      sourceLabel: 'Guess',
      verifiedAt: '',
    },
  ]);
  assert.equal(normalized[0].isOfficial, false);
});

test('Milestone 2: legacy 15Q full-scope custom quiz without explicit assessmentType is NOT misclassified as tier1_full_mock', () => {
  const kind = resolveAssessmentKind({
    subjectScope: 'full',
    questionCount: 15,
    maxScore: 30,
    testId: 'prac_mixed_123',
    testTitle: 'Quick 15-Q Practice',
  });
  assert.equal(kind, 'custom_practice');
});
