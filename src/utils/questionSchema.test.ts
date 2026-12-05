import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deriveMetadataFromSeedOrTag,
  formatMetadataBadge,
  isVerifiedForScoredExam,
  normalizeQuestionDoc,
  validateQuestionRecord,
} from './questionSchema';

test('normalizeQuestionDoc rejects missing or out-of-range correctIndex instead of defaulting to Option A (0)', () => {
  const missingAns = normalizeQuestionDoc(
    {
      subject: 'quant',
      topic: 'Percentage',
      questionEn: 'What is 10% of 200?',
      optionsEn: ['10', '20', '30', '40'],
    },
    'q_missing'
  );
  assert.equal(missingAns, null);

  const outOfRangeAns = normalizeQuestionDoc(
    {
      subject: 'quant',
      topic: 'Percentage',
      questionEn: 'What is 10% of 200?',
      optionsEn: ['10', '20', '30', '40'],
      correctIndex: 5,
    },
    'q_oob'
  );
  assert.equal(outOfRangeAns, null);

  const valid = normalizeQuestionDoc(
    {
      subject: 'quant',
      topic: 'Percentage',
      questionEn: 'What is 10% of 200?',
      optionsEn: ['10', '20', '30', '40'],
      correctIndex: 1,
      verificationStatus: 'admin_verified',
      subjectId: 'quant',
      subSectionId: 'quant__arithmetic',
      microTopicId: 'quant__arithmetic__quant_percentage',
    },
    'q_valid'
  );
  assert.ok(valid);
  assert.equal(valid.correctIndex, 1);
  assert.equal(valid.verificationStatus, 'admin_verified');
  assert.equal(valid.microTopicId, 'quant__arithmetic__quant_percentage');
});

test('normalizeQuestionDoc rejects duplicate or empty options', () => {
  const dup = normalizeQuestionDoc(
    {
      subject: 'english',
      topic: 'Vocabulary',
      questionEn: 'Choose synonym of Rapid:',
      optionsEn: ['Fast', 'fast', 'Slow', 'Lazy'],
      correctIndex: 0,
    },
    'q_dup'
  );
  assert.equal(dup, null);

  const check = validateQuestionRecord({
    subject: 'english',
    questionEn: 'Choose synonym of Rapid:',
    optionsEn: ['Fast', 'Quick', 'Slow', 'Lazy'],
    correctIndex: 0,
  });
  assert.equal(check.ok, true);
});

test('deriveMetadataFromSeedOrTag never fabricates fake PYQ years or shifts when absent', () => {
  const noTag = deriveMetadataFromSeedOrTag('', 'q_random_999');
  assert.equal(noTag.year, '');
  assert.equal(noTag.shift, '');
  assert.equal(noTag.tier, '');

  const genuine = deriveMetadataFromSeedOrTag('SSC CGL 2024 Tier-1 | Shift-2', 'q_pyq_1');
  assert.equal(genuine.year, '2024');
  assert.equal(genuine.tier, 'Tier-1');
  assert.equal(genuine.shift, 'Shift-2');

  const badge = formatMetadataBadge({ id: 'q_practice', source: 'Curated Practice Bank' });
  assert.ok(!badge.includes('Shift-'));
  assert.ok(!/202[1-4]/.test(badge));
});

test('isVerifiedForScoredExam excludes ai_generated_unverified, pending_review, and rejected questions', () => {
  assert.equal(isVerifiedForScoredExam({ verificationStatus: 'verified_pyq' }), true);
  assert.equal(isVerifiedForScoredExam({ verificationStatus: 'admin_verified' }), true);
  assert.equal(isVerifiedForScoredExam({ verificationStatus: undefined }), true);
  assert.equal(isVerifiedForScoredExam({ verificationStatus: 'ai_generated_unverified' }), false);
  assert.equal(isVerifiedForScoredExam({ verificationStatus: 'pending_review' }), false);
  assert.equal(isVerifiedForScoredExam({ verificationStatus: 'rejected' }), false);
});
