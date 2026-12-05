import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeExamCountdown,
  evaluateMilestoneRewards,
  loadGiftPreferences,
  saveGiftPreferences,
  loadStarredIds,
  toggleStarredId,
} from './giftAndFocusConfig';

test('computeExamCountdown computes positive days remaining and preparation phase cleanly', () => {
  const now = new Date('2026-08-01T10:00:00+05:30').getTime();
  const c45 = computeExamCountdown('2026-09-15', now);
  assert.equal(c45.hasDate, true);
  assert.equal(c45.daysRemaining, 45);
  assert.equal(c45.phase, 'speed_sprint');

  const c10 = computeExamCountdown('2026-08-11', now);
  assert.equal(c10.daysRemaining, 10);
  assert.equal(c10.phase, 'final_revision');

  const empty = computeExamCountdown('', now);
  assert.equal(empty.hasDate, false);
  assert.equal(empty.daysRemaining, null);
});

test('evaluateMilestoneRewards unlocks custom or default treats based on real metrics', () => {
  const uid = 'test_gift_user_1';
  saveGiftPreferences(uid, {
    nickname: 'Champ',
    targetExamName: 'SSC CGL 2026 Tier-I',
    targetDateIso: '2026-09-15',
    dailyNote: 'Roz thoda, par roz — you got this!',
    calmFocusMode: true,
    autoPopupQuizEnabled: false,
    customTreats: {
      streak_3: 'Cold Coffee Treat!',
    },
  });

  const prefs = loadGiftPreferences(uid);
  assert.equal(prefs.nickname, 'Champ');
  assert.equal(prefs.calmFocusMode, true);
  assert.equal(prefs.autoPopupQuizEnabled, false);

  const rewards = evaluateMilestoneRewards(
    {
      currentStreakDays: 4,
      questionsAttempted: 120,
      mocksCompleted: 1,
      calcBestQpm: 11,
      vocabMasteredCount: 12,
    },
    prefs
  );

  const streak3 = rewards.find((r) => r.id === 'streak_3');
  assert.ok(streak3);
  assert.equal(streak3.unlocked, true);
  assert.equal(streak3.rewardText, 'Cold Coffee Treat!');

  const questions500 = rewards.find((r) => r.id === 'questions_500');
  assert.ok(questions500);
  assert.equal(questions500.unlocked, false);
});

test('toggleStarredId persists unified starred revision IDs cleanly', () => {
  const uid = 'test_star_user_1';
  assert.deepEqual(loadStarredIds(uid, 'formula'), []);
  toggleStarredId(uid, 'formula', 'builtin_quant_algebra_1');
  assert.deepEqual(loadStarredIds(uid, 'formula'), ['builtin_quant_algebra_1']);
  toggleStarredId(uid, 'formula', 'builtin_quant_algebra_1');
  assert.deepEqual(loadStarredIds(uid, 'formula'), []);
});
