import assert from 'node:assert/strict';
import test from 'node:test';
import type { QuestionDoc, QuestionInput } from '../types/exam';
import { buildAdaptiveQuestionSelection, selectCustomMockQuestions } from './examEngine';
import { assembleTier1Questions } from './tier1Engine';
import { assembleTier2Questions, assembleTier2SpecializedPool } from './tier2Engine';
import {
  analyzePyqDataset,
  classifyQuestionCategory,
  getExamPatternConfig,
  isolateCoreExamQuestions,
  validateGeneratedQuestion,
  validateQuestionBatch,
} from './sscExamIntelligence';

function makeQ(overrides: Partial<QuestionDoc>): QuestionDoc {
  return {
    id: overrides.id || 'q_1',
    subject: overrides.subject || 'quant',
    topic: overrides.topic || 'Percentage',
    subjectId: overrides.subjectId,
    subSectionId: overrides.subSectionId,
    microTopicId: overrides.microTopicId,
    difficulty: overrides.difficulty || 'medium',
    source: overrides.source || 'Verified Bank',
    verificationStatus: overrides.verificationStatus ?? 'admin_verified',
    questionEn: overrides.questionEn || 'What is 25% of 200?',
    optionsEn: overrides.optionsEn || ['40', '50', '60', '75'],
    correctIndex: overrides.correctIndex ?? 1,
    createdBy: 'admin',
    yearTag: overrides.yearTag,
    metadata: overrides.metadata,
  };
}

test('getExamPatternConfig returns versioned SSC CGL Tier-I and Tier-II specifications', () => {
  const cfg2026 = getExamPatternConfig('2026');
  assert.equal(cfg2026.tier1.totalQuestions, 100);
  assert.equal(cfg2026.tier1.positiveMarks, 2);
  assert.equal(cfg2026.tier1.negativeMarks, 0.5);
  assert.equal(cfg2026.tier2.paper1MeritQuestions, 130);
  assert.equal(cfg2026.tier2.paper1ComputerQuestions, 20);
  assert.equal(cfg2026.tier2.destKeyDepressions, 2000);
  assert.equal(cfg2026.tier2.positiveMarksPaper1, 3);
  assert.equal(cfg2026.tier2.negativeMarksPaper1, 1);
  assert.equal(cfg2026.tier2.paper2Questions, 100);
  assert.equal(cfg2026.tier2.paper3Questions, 100);
});

test('Tier-II specialized questions never leak into Tier-I, Paper-I Merit, adaptive, or custom core pools', () => {
  const mixedPool: QuestionDoc[] = [
    makeQ({ id: 'core_quant_1', subject: 'quant', subjectId: 'quant', microTopicId: 'quant__arithmetic__percentage' }),
    makeQ({ id: 'core_ga_1', subject: 'ga', subjectId: 'ga_polity', microTopicId: 'ga_polity__rights_duties__fundamental_rights' }),
    makeQ({ id: 'comp_1', subject: 'ga', topic: 'CPU', subjectId: 'tier2_computer', microTopicId: 'tier2_computer__basics__org_cpu' }),
    makeQ({ id: 'stat_1', subject: 'quant', topic: 'Skewness', subjectId: 'tier2_statistics', microTopicId: 'tier2_statistics__descriptive__moments_skewness' }),
    makeQ({ id: 'fin_1', subject: 'ga', topic: 'CAG Audit', subjectId: 'tier2_finance_economics', microTopicId: 'tier2_finance_economics__economics_governance__cag_finance_commission' }),
  ];

  const tier1Core = isolateCoreExamQuestions(mixedPool, 'tier1');
  assert.deepEqual(
    tier1Core.map((q) => q.id),
    ['core_quant_1', 'core_ga_1']
  );

  const compPool = assembleTier2SpecializedPool(mixedPool, 'tier2_computer', 20, 'seed');
  assert.deepEqual(
    compPool.map((q) => q.id),
    ['comp_1']
  );

  const statPool = assembleTier2SpecializedPool(mixedPool, 'tier2_paper2_statistics', 100, 'seed');
  assert.deepEqual(
    statPool.map((q) => q.id),
    ['stat_1']
  );

  const finPool = assembleTier2SpecializedPool(mixedPool, 'tier2_paper3_finance', 100, 'seed');
  assert.deepEqual(
    finPool.map((q) => q.id),
    ['fin_1']
  );

  const tier1Res = assembleTier1Questions(mixedPool, 's1');
  assert.ok(!tier1Res.questionIds.includes('comp_1'));
  assert.ok(!tier1Res.questionIds.includes('stat_1'));
  assert.ok(!tier1Res.questionIds.includes('fin_1'));

  const tier2Paper1 = assembleTier2Questions(mixedPool, 's2', 'compact_100');
  assert.ok(!tier2Paper1.questionIds.includes('comp_1'));
  assert.ok(!tier2Paper1.questionIds.includes('stat_1'));
  assert.ok(!tier2Paper1.questionIds.includes('fin_1'));

  const adaptive = buildAdaptiveQuestionSelection({
    allQuestions: mixedPool,
    revisionItems: [],
    subjectScope: 'full',
    count: 10,
    seedKey: 'adp',
  });
  assert.deepEqual(adaptive.questionIds.sort(), ['core_ga_1', 'core_quant_1']);

  const customAll = selectCustomMockQuestions({
    allQuestions: mixedPool,
    filterValue: 'all',
    count: 10,
    seedKey: 'cust',
  });
  assert.deepEqual(customAll.questionIds.sort(), ['core_ga_1', 'core_quant_1']);
});

test('validateGeneratedQuestion enforces distinct options, valid index, near-duplicate check, and math accuracy', () => {
  const dupOpts: QuestionInput = makeQ({ optionsEn: ['10', '10', '20', '30'], correctIndex: 0 });
  assert.equal(validateGeneratedQuestion(dupOpts).valid, false);

  const badAlgebra: QuestionInput = makeQ({
    subject: 'quant',
    topic: 'Algebra',
    questionEn: 'If x + 1/x = 5, find the value of x² + 1/x².',
    optionsEn: ['21', '23', '25', '27'],
    correctIndex: 2, // wrong: 5^2 - 2 = 23 (index 1)
  });
  const algRes = validateGeneratedQuestion(badAlgebra);
  assert.equal(algRes.valid, false);
  assert.ok(algRes.reasons[0].includes('23'));

  const goodAlgebra: QuestionInput = { ...badAlgebra, correctIndex: 1 };
  assert.equal(validateGeneratedQuestion(goodAlgebra).valid, true);

  const batchRes = validateQuestionBatch([
    goodAlgebra,
    { ...goodAlgebra, questionEn: 'If x + 1/x = 5 find the value of x² + 1/x²' },
  ]);
  assert.equal(batchRes.accepted.length, 1);
  assert.equal(batchRes.rejected.length, 1);
});

test('analyzePyqDataset computes honest year/tier stats strictly from supplied questions', () => {
  const sample = [
    makeQ({ id: 'p1', verificationStatus: 'verified_pyq', yearTag: 'SSC CGL 2023 Tier-I', metadata: { exam: 'SSC CGL', year: '2023', tier: 'Tier-I', shift: 'S1' } }),
    makeQ({ id: 'p2', subject: 'english', topic: 'Idioms', verificationStatus: 'admin_verified' }),
    makeQ({ id: 'p3', subject: 'ga', topic: 'Polity', verificationStatus: 'ai_generated_unverified' }),
  ];

  const report = analyzePyqDataset(sample);
  assert.equal(report.totalQuestionsAnalyzed, 3);
  assert.equal(report.verifiedPyqCount, 1);
  assert.equal(report.adminVerifiedCount, 1);
  assert.equal(report.aiOrUnverifiedCount, 1);
  assert.equal(classifyQuestionCategory(sample[0]), 'PYQ');
  assert.equal(classifyQuestionCategory(sample[1]), 'Vocabulary');
  assert.equal(classifyQuestionCategory(sample[2]), 'Static Fact');
});
