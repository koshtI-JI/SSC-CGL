import assert from 'node:assert/strict';
import test from 'node:test';
import { STARTER_QUESTIONS } from '../data/sscStarterBank';
import { normalizeQuestionDoc } from './questionSchema';
import {
  assembleTier2OfficialPaper1,
  assembleTier2Paper1Section1,
  assembleTier2Paper1Section2,
  assembleTier2Questions,
  SSC_CGL_2026_TIER2_SPEC,
  TIER2_NEGATIVE_MARKS,
  TIER2_OFFICIAL_2026_QUOTAS,
  TIER2_POSITIVE_MARKS,
  TIER2_SECTION_ORDER,
  TIER2_SECTION_QUOTAS,
  TIER2_TOTAL_QUESTIONS,
} from './tier2Engine';
import type { QuestionDoc } from '../types/exam';

function getNormalizedStarter(): QuestionDoc[] {
  return STARTER_QUESTIONS.map((s) =>
    normalizeQuestionDoc(s as unknown as Record<string, unknown>, s.seedId)
  ).filter((q): q is QuestionDoc => q !== null);
}

test('SSC CGL 2026 Tier-II specification encodes exact Paper-I, Computer, DEST, Paper-II Statistics, and Paper-III Finance & Economics rules', () => {
  assert.equal(SSC_CGL_2026_TIER2_SPEC.paper1.session1DurationMinutes, 135);
  assert.equal(SSC_CGL_2026_TIER2_SPEC.paper1.session2DurationMinutes, 15);
  assert.equal(SSC_CGL_2026_TIER2_SPEC.paper1.meritQuestions, 130);
  assert.equal(SSC_CGL_2026_TIER2_SPEC.paper1.meritMaxMarks, 390);
  assert.equal(SSC_CGL_2026_TIER2_SPEC.paper1.computerQualifyingQuestions, 20);
  assert.equal(SSC_CGL_2026_TIER2_SPEC.paper1.computerQualifyingMaxMarks, 60);
  assert.equal(SSC_CGL_2026_TIER2_SPEC.paper1.positiveMarks, 3);
  assert.equal(SSC_CGL_2026_TIER2_SPEC.paper1.negativeMarks, 1);
  assert.deepEqual(TIER2_OFFICIAL_2026_QUOTAS, {
    quant: 30,
    reasoning: 30,
    english: 45,
    ga: 25,
  });
  assert.equal(SSC_CGL_2026_TIER2_SPEC.paper2Optional.optional, true);
  assert.equal(SSC_CGL_2026_TIER2_SPEC.paper2Optional.questions, 100);
  assert.equal(SSC_CGL_2026_TIER2_SPEC.paper2Optional.maxMarks, 200);
  assert.equal(SSC_CGL_2026_TIER2_SPEC.paper3Optional.optional, true);
  assert.equal(SSC_CGL_2026_TIER2_SPEC.paper3Optional.questions, 100);
  assert.equal(SSC_CGL_2026_TIER2_SPEC.paper3Optional.maxMarks, 200);
});

test('assembleTier2Paper1Section1 builds exact 60-Q Section-I (30 Math + 30 Reasoning) and excludes unverified AI & optional Paper-II/III questions', () => {
  const starter = getNormalizedStarter();
  const unverifiedAi: QuestionDoc = {
    ...starter[0],
    id: 'ai_unverified_1',
    subject: 'quant',
    verificationStatus: 'ai_generated_unverified',
  };
  const optionalStats: QuestionDoc = {
    ...starter[0],
    id: 'stats_paper2_1',
    subject: 'quant',
    subjectId: 'tier2_statistics',
    verificationStatus: 'admin_verified',
  };

  const sec1 = assembleTier2Paper1Section1([...starter, unverifiedAi, optionalStats], 'sec1_seed');
  assert.equal(sec1.isComplete, true);
  assert.equal(sec1.questionIds.length, 60);
  assert.equal(sec1.countsBySubject.quant, 30);
  assert.equal(sec1.countsBySubject.reasoning, 30);
  assert.equal(sec1.questionIds.includes('ai_unverified_1'), false);
  assert.equal(sec1.questionIds.includes('stats_paper2_1'), false);
  assert.equal(sec1.excludedUnverifiedCount, 1);
});

test('assembleTier2OfficialPaper1 and Section-II report exact shortages without padding unrelated subjects', () => {
  const starter = getNormalizedStarter(); // 30 English in starter, official Section-II wants 45 English
  const official = assembleTier2OfficialPaper1(starter, 'official_seed');
  assert.equal(official.isComplete, false);
  assert.deepEqual(official.shortfalls, ['english']);
  assert.equal(official.shortfallCounts.english, 15);
  assert.equal(official.countsBySubject.quant, 30);
  assert.equal(official.countsBySubject.reasoning, 30);
  assert.equal(official.countsBySubject.english, 30);
  assert.equal(official.countsBySubject.ga, 25);

  const sec2 = assembleTier2Paper1Section2(starter, 'sec2_seed');
  assert.equal(sec2.isComplete, false);
  assert.equal(sec2.countsBySubject.english, 30);
  assert.equal(sec2.countsBySubject.ga, 25);
  assert.equal(sec2.shortfallCounts.english, 15);
});

test('assembleTier2Questions compact_100 builds complete 100-Q Tier-II simulation from bundled starter bank', () => {
  const starter = getNormalizedStarter();
  const res = assembleTier2Questions(starter, 'tier2_seed_01');

  assert.equal(res.isComplete100, true);
  assert.equal(res.questionIds.length, TIER2_TOTAL_QUESTIONS);
  assert.deepEqual(res.shortfalls, []);
  assert.deepEqual(res.countsBySubject, TIER2_SECTION_QUOTAS);
  assert.equal(new Set(res.questionIds).size, TIER2_TOTAL_QUESTIONS);
  assert.equal(TIER2_POSITIVE_MARKS, 3);
  assert.equal(TIER2_NEGATIVE_MARKS, 1);
  assert.deepEqual(TIER2_SECTION_ORDER, ['quant', 'reasoning', 'english', 'ga']);
});

test('assembleTier2Questions reports shortfalls accurately on partial question bank', () => {
  const starter = getNormalizedStarter().slice(0, 12);
  const res = assembleTier2Questions(starter, 'tier2_partial');

  assert.equal(res.isComplete100, false);
  assert.ok(res.shortfalls.length > 0);
  assert.equal(res.questionIds.length, 12);
});
