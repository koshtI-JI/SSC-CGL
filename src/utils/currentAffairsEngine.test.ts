import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURRENT_AFFAIRS_CAPSULES,
  CURRENT_AFFAIRS_MCQS,
} from '../data/currentAffairsCapsule';
import {
  filterCurrentAffairsCapsules,
  scoreCurrentAffairsQuiz,
  selectRapidCurrentAffairsQuiz,
} from './currentAffairsEngine';

test('CURRENT_AFFAIRS_CAPSULES and MCQs are well-formed bilingual datasets', () => {
  assert.ok(CURRENT_AFFAIRS_CAPSULES.length >= 24);
  assert.ok(CURRENT_AFFAIRS_MCQS.length >= 16);
  for (const mcq of CURRENT_AFFAIRS_MCQS) {
    assert.equal(mcq.optionsEn.length, 4);
    assert.equal(mcq.optionsHi.length, 4);
    assert.ok([0, 1, 2, 3].includes(mcq.correctIndex));
  }
});

test('filterCurrentAffairsCapsules filters accurately by category, query, and highYield', () => {
  const sports = filterCurrentAffairsCapsules({ category: 'sports', query: '' });
  assert.ok(sports.length >= 3);
  assert.ok(sports.every((item) => item.category === 'sports'));

  const gukesh = filterCurrentAffairsCapsules({ category: 'all', query: 'gukesh' });
  assert.ok(gukesh.length >= 1);
  assert.ok(gukesh.some((item) => item.id === 'ca_09'));

  const highYield = filterCurrentAffairsCapsules({
    category: 'all',
    query: '',
    onlyHighYield: true,
  });
  assert.ok(highYield.length > 0 && highYield.length < CURRENT_AFFAIRS_CAPSULES.length);
});

test('selectRapidCurrentAffairsQuiz and scoreCurrentAffairsQuiz apply SSC +2/-0.5 marking accurately', () => {
  const quiz = selectRapidCurrentAffairsQuiz({ category: 'all', limit: 10 });
  assert.equal(quiz.length, 10);

  const answers: Record<string, number> = {
    [quiz[0].id]: quiz[0].correctIndex,
    [quiz[1].id]: quiz[1].correctIndex,
    [quiz[2].id]: (quiz[2].correctIndex + 1) % 4, // intentional wrong answer
  };

  const result = scoreCurrentAffairsQuiz(quiz, answers);
  assert.equal(result.total, 10);
  assert.equal(result.attempted, 3);
  assert.equal(result.correct, 2);
  assert.equal(result.wrong, 1);
  assert.equal(result.marks20, 3.5);
  assert.equal(result.accuracyPercent, 67);
});
