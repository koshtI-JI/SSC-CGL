import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VERIFIED_PROJECT_MEMORY,
  canAiSelfVerifyMemory,
  computeAssistantLearningLevel,
  createProposedMemoryRecord,
  promoteMemoryRecord,
  rejectMemoryRecord,
  retrieveRelevantMemory,
  sanitizeMemoryRecordInput,
} from './projectBrain';

test('seeded Project Brain contains verified records and zero secrets', () => {
  assert.ok(VERIFIED_PROJECT_MEMORY.length >= 10);
  for (const rec of VERIFIED_PROJECT_MEMORY) {
    assert.equal(rec.verificationStatus, 'verified');
    assert.ok(rec.sourceRef.length > 0);
    const check = sanitizeMemoryRecordInput(`${rec.title}\n${rec.summary}`);
    assert.equal(check.ok, true, `Seeded record ${rec.id} failed sanitization: ${check.reason}`);
  }
});

test('AI cannot self-verify memory records and secrets/PII fields are blocked', () => {
  assert.equal(canAiSelfVerifyMemory(), false);

  assert.equal(sanitizeMemoryRecordInput('ghp_1234567890abcdefghijklmnop').ok, false);
  assert.equal(sanitizeMemoryRecordInput('Bearer eyJhbGciOiJIUzI1NiJ9.payload').ok, false);
  assert.equal(sanitizeMemoryRecordInput('currentPassword=secret123').ok, false);

  assert.throws(() =>
    createProposedMemoryRecord({
      kind: 'known_bug',
      title: 'Token leak test',
      summary: 'Do not store gsk_abcdefghijklmnopqrstuv',
      sourceRef: 'test.ts',
    })
  );
});

test('proposed memory stays proposed until explicit Admin promotion or rejection with reason', () => {
  const proposed = createProposedMemoryRecord({
    kind: 'regression_lesson',
    title: 'History Smart Topic strict pool verification',
    summary: 'Verified that History drills never pull Polity or Economy questions.',
    sourceRef: 'src/utils/syllabusCatalog.ts',
    tags: ['history', 'smart-topic'],
  });
  assert.equal(proposed.verificationStatus, 'proposed');

  assert.throws(() => promoteMemoryRecord(proposed, '   '));
  const verified = promoteMemoryRecord(proposed, 'koshtiji@admin');
  assert.equal(verified.verificationStatus, 'verified');
  assert.equal(verified.version, 2);
  assert.equal(verified.verifiedBy, 'koshtiji@admin');

  assert.throws(() => rejectMemoryRecord(proposed, 'no', 'koshtiji@admin'));
  const rejected = rejectMemoryRecord(proposed, 'Superseded by M3 unit suite', 'koshtiji@admin');
  assert.equal(rejected.verificationStatus, 'rejected');
  assert.equal(rejected.rejectionReason, 'Superseded by M3 unit suite');
});

test('retrieveRelevantMemory excludes rejected records by default and ranks tag matches first', () => {
  const rejected = rejectMemoryRecord(
    createProposedMemoryRecord({
      kind: 'rejected_proposal',
      title: 'Bad history fallback idea',
      summary: 'History fallback to all GA',
      sourceRef: 'rejected',
      tags: ['history'],
    }),
    'Violates strict topic filtering',
    'admin'
  );

  const matches = retrieveRelevantMemory('History smart topic', [...VERIFIED_PROJECT_MEMORY, rejected], {
    limit: 4,
  });
  assert.ok(matches.length >= 1);
  assert.equal(matches[0].record.id, 'mem_reg_m3_smart_topic');
  assert.equal(matches.some((m) => m.record.id === rejected.id), false);
});

test('computeAssistantLearningLevel computes deterministic levels with honest disclaimer', () => {
  const learner = computeAssistantLearningLevel({
    verifiedTasksCount: 0,
    testsAddedCount: 4,
    regressionsCaughtCount: 0,
    securityChecksPassedCount: 0,
    crossModuleReviewsCount: 0,
    acceptedProposalsCount: 0,
    rejectedProposalsCount: 0,
    unresolvedRisksCount: 2,
    verifiedMemoryCount: 5,
    proposedMemoryCount: 1,
  });
  assert.equal(learner.level, 'Learner');
  assert.equal(learner.nextLevel, 'Apprentice');
  assert.match(learner.disclaimer, /NOT LLM weight fine-tuning/i);

  const reviewer = computeAssistantLearningLevel({
    verifiedTasksCount: 8,
    testsAddedCount: 28,
    regressionsCaughtCount: 6,
    securityChecksPassedCount: 4,
    crossModuleReviewsCount: 3,
    acceptedProposalsCount: 8,
    rejectedProposalsCount: 1,
    unresolvedRisksCount: 1,
    verifiedMemoryCount: 12,
    proposedMemoryCount: 0,
  });
  assert.equal(reviewer.level, 'Reviewer');
  assert.equal(reviewer.nextLevel, 'Maintainer');
});
