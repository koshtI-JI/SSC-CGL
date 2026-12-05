import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCalculationPrompt,
  checkCalculationAnswer,
  recordCalcDrillResult,
  loadCalcDrillStats,
  type CalcDrillMode,
} from './calculationDrill';

test('buildCalculationPrompt generates valid questions across all SSC speed drill modes', () => {
  const modes: CalcDrillMode[] = ['squares', 'cubes', 'tables', 'fractions', 'roots', 'mixed'];
  for (const mode of modes) {
    for (let i = 0; i < 10; i += 1) {
      const q = buildCalculationPrompt(mode, `seed_${mode}_${i}`);
      assert.ok(q.prompt.length > 0, `Empty prompt for ${mode}`);
      assert.ok(Number.isFinite(q.answer), `Non-finite answer for ${mode}`);
      assert.ok(q.hint.length > 0, `Missing hint for ${mode}`);
    }
  }
});

test('checkCalculationAnswer validates exact integers and SSC percentage-to-fraction tolerance cleanly', () => {
  const sq = {
    id: 'q1',
    mode: 'squares' as const,
    prompt: '27² = ?',
    answer: 729,
    tolerance: 0,
    unitLabel: '',
    hint: '27 × 27 = 729',
  };
  assert.equal(checkCalculationAnswer(sq, '729').isCorrect, true);
  assert.equal(checkCalculationAnswer(sq, ' 729 ').isCorrect, true);
  assert.equal(checkCalculationAnswer(sq, '728').isCorrect, false);
  assert.equal(checkCalculationAnswer(sq, '').isCorrect, false);

  const frac = {
    id: 'q2',
    mode: 'fractions' as const,
    prompt: '1/14 = ? %',
    answer: 7.14,
    tolerance: 0.06,
    unitLabel: '%',
    hint: '1/14 = 7.14% (or 7 1/7%)',
  };
  assert.equal(checkCalculationAnswer(frac, '7.14').isCorrect, true);
  assert.equal(checkCalculationAnswer(frac, '7.14%').isCorrect, true);
  assert.equal(checkCalculationAnswer(frac, '7.15').isCorrect, true);
  assert.equal(checkCalculationAnswer(frac, '7.5').isCorrect, false);
});

test('recordCalcDrillResult persists personal best QPM and total solved', () => {
  const uid = 'test_calc_user_1';
  const before = loadCalcDrillStats(uid);
  assert.equal(before.sessionsCompleted, 0);

  const after1 = recordCalcDrillResult(uid, {
    correctCount: 24,
    totalCount: 26,
    durationSec: 120,
  });
  assert.equal(after1.sessionsCompleted, 1);
  assert.equal(after1.totalCorrect, 24);
  assert.equal(after1.bestQpm, 12);

  const after2 = recordCalcDrillResult(uid, {
    correctCount: 15,
    totalCount: 20,
    durationSec: 180,
  });
  assert.equal(after2.sessionsCompleted, 2);
  assert.equal(after2.totalCorrect, 39);
  assert.equal(after2.bestQpm, 12);
});
