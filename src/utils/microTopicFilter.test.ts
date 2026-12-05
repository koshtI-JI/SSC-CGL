import test from 'node:test';
import assert from 'node:assert/strict';
import type { QuestionDoc } from '../types/exam';
import { createDefaultSyllabusCatalog } from './syllabusTaxonomy';
import {
  analyzeLegacyQuestionMappings,
  computeAdminSyllabusValidationStats,
  computeMicroTopicBadge,
  computeSyllabusProgressSummary,
  matchesExactMicroTopic,
  selectExactMicroTopicQuestions,
  type MicroTopicProgressRecord,
} from './microTopicFilter';

function makeQ(overrides: Partial<QuestionDoc>): QuestionDoc {
  return {
    id: overrides.id || 'q_1',
    subject: overrides.subject || 'ga',
    topic: overrides.topic || 'Indus Valley Civilization',
    subjectId: overrides.subjectId,
    subSectionId: overrides.subSectionId,
    microTopicId: overrides.microTopicId,
    difficulty: 'medium',
    source: 'Test Bank',
    verificationStatus: overrides.verificationStatus ?? 'admin_verified',
    questionEn: overrides.questionEn || 'Sample question stem for Indus Valley?',
    optionsEn: ['A', 'B', 'C', 'D'],
    correctIndex: 0,
    createdBy: 'admin',
    ...overrides,
  };
}

const TARGET = {
  subjectId: 'ga_history',
  subSectionId: 'ga_history__ancient',
  microTopicId: 'ga_history__ancient__indus_valley',
};

test('Part H1 strict 3-ID exact micro-topic filtering satisfies all 8 isolation proofs', () => {
  const exactQ = makeQ({ id: 'exact_1', ...TARGET });
  const wrongSubSectionQ = makeQ({
    id: 'wrong_sub',
    subjectId: 'ga_history',
    subSectionId: 'ga_history__medieval',
    microTopicId: 'ga_history__ancient__indus_valley',
  });
  const wrongMicroTopicQ = makeQ({
    id: 'wrong_micro',
    subjectId: 'ga_history',
    subSectionId: 'ga_history__ancient',
    microTopicId: 'ga_history__ancient__vedic_period',
  });
  const sameTitleOtherSubjectQ = makeQ({
    id: 'other_subject',
    subject: 'english',
    topic: 'Indus Valley Civilization',
    subjectId: 'english',
    subSectionId: 'english__vocabulary',
    microTopicId: 'english__vocabulary__vocab',
  });
  const missingTopicIdQ = makeQ({
    id: 'missing_id',
    subjectId: 'ga_history',
    subSectionId: 'ga_history__ancient',
    microTopicId: undefined,
  });
  const unmappedLegacyQ = makeQ({
    id: 'legacy_unmapped',
    subject: 'ga',
    topic: 'History',
    subjectId: undefined,
    subSectionId: undefined,
    microTopicId: undefined,
  });
  const parentSubjectOnlyQ = makeQ({
    id: 'parent_only',
    subject: 'ga',
    topic: 'Ancient History',
    subjectId: 'ga_history',
    subSectionId: undefined,
    microTopicId: undefined,
  });
  const rejectedQ = makeQ({
    id: 'rejected_q',
    ...TARGET,
    verificationStatus: 'rejected',
  });

  // Proof 1: Exact match accepted
  assert.equal(matchesExactMicroTopic(exactQ, TARGET), true);
  // Proof 2: Correct parent subject + wrong subsection rejected
  assert.equal(matchesExactMicroTopic(wrongSubSectionQ, TARGET), false);
  // Proof 3: Correct subject + subsection + wrong micro-topic rejected
  assert.equal(matchesExactMicroTopic(wrongMicroTopicQ, TARGET), false);
  // Proof 4: Same topic title in another subject rejected
  assert.equal(matchesExactMicroTopic(sameTitleOtherSubjectQ, TARGET), false);
  // Proof 5: Missing topic ID rejected
  assert.equal(matchesExactMicroTopic(missingTopicIdQ, TARGET), false);
  // Proof 6: Unmapped legacy question rejected
  assert.equal(matchesExactMicroTopic(unmappedLegacyQ, TARGET), false);
  // Proof 7: Parent-subject question rejected
  assert.equal(matchesExactMicroTopic(parentSubjectOnlyQ, TARGET), false);
  // Rejected verification status excluded
  assert.equal(matchesExactMicroTopic(rejectedQ, TARGET), false);

  // Proof 8: Insufficient exact questions NEVER triggers hidden broad fallback
  const pool = selectExactMicroTopicQuestions(
    [
      exactQ,
      wrongSubSectionQ,
      wrongMicroTopicQ,
      sameTitleOtherSubjectQ,
      missingTopicIdQ,
      unmappedLegacyQ,
      parentSubjectOnlyQ,
      rejectedQ,
    ],
    TARGET,
    10
  );
  assert.equal(pool.exactQuestions.length, 1);
  assert.equal(pool.exactQuestions[0].id, 'exact_1');
  assert.equal(pool.shortfallCount, 9);
  assert.equal(pool.hasBroadFallback, false);
});

test('computeMicroTopicBadge never marks a topic as mastered merely because it was read', () => {
  const readOnly: MicroTopicProgressRecord = {
    microTopicId: TARGET.microTopicId,
    subjectId: TARGET.subjectId,
    subSectionId: TARGET.subSectionId,
    markedAsRead: true,
    lastReadAtMs: Date.now(),
    testsAttempted: 0,
    bestAccuracy: 0,
    updatedAtMs: Date.now(),
  };
  assert.equal(computeMicroTopicBadge(readOnly), 'read');

  const practicedLowAcc: MicroTopicProgressRecord = {
    ...readOnly,
    testsAttempted: 2,
    bestAccuracy: 65,
  };
  assert.equal(computeMicroTopicBadge(practicedLowAcc), 'practiced');

  const singleHighAcc: MicroTopicProgressRecord = {
    ...readOnly,
    testsAttempted: 1,
    bestAccuracy: 85,
  };
  // Part 14: single attempt never overclaims long-term mastery
  assert.equal(computeMicroTopicBadge(singleHighAcc), 'practiced');

  const mastered: MicroTopicProgressRecord = {
    ...readOnly,
    testsAttempted: 2,
    bestAccuracy: 85,
  };
  assert.equal(computeMicroTopicBadge(mastered), 'mastered');
});

test('progress rollup calculates GA and overall percentages cleanly without double-counting', () => {
  const catalog = createDefaultSyllabusCatalog();
  const progress: Record<string, MicroTopicProgressRecord> = {
    [TARGET.microTopicId]: {
      microTopicId: TARGET.microTopicId,
      subjectId: TARGET.subjectId,
      subSectionId: TARGET.subSectionId,
      markedAsRead: true,
      testsAttempted: 2,
      bestAccuracy: 90,
      updatedAtMs: Date.now(),
    },
  };
  const summary = computeSyllabusProgressSummary(catalog, progress);
  assert.equal(summary.overall.masteredCount, 1);
  assert.equal(summary.overall.readCount, 1);
  assert.equal(summary.generalAwareness.masteredCount, 1);
  assert.equal(summary.bySubject['ga_history'].masteredCount, 1);
  assert.equal(summary.bySubSection['ga_history__ancient'].masteredCount, 1);
});

test('legacy question migration analyzer suggests exact matches and flags ambiguous topics without silent mapping', () => {
  const catalog = createDefaultSyllabusCatalog();
  const suggestions = analyzeLegacyQuestionMappings(
    [
      makeQ({ id: 'q_exact', subject: 'ga', topic: 'Indus Valley Civilization' }),
      makeQ({ id: 'q_ambig', subject: 'ga', topic: 'History' }),
      makeQ({ id: 'q_unmapped', subject: 'ga', topic: 'Random Unknown Label 999' }),
    ],
    catalog
  );

  assert.equal(suggestions[0].status, 'exact_suggestion');
  assert.equal(suggestions[0].suggested?.microTopicId, 'ga_history__ancient__indus_valley');
  assert.equal(suggestions[1].status, 'ambiguous');
  assert.equal(suggestions[2].status, 'unmapped');

  const stats = computeAdminSyllabusValidationStats(
    catalog,
    [
      makeQ({ id: 'q_ai', ...TARGET, verificationStatus: 'ai_generated_unverified' }),
      makeQ({ id: 'q_unm', subject: 'ga', topic: 'History' }),
    ],
    []
  );
  assert.equal(stats.aiGeneratedAwaitingReview, 1);
  assert.equal(stats.questionsMissingCanonicalTags, 1);
});
