import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getBuiltInContentSuppression,
  loadLocalMockDetail,
  loadLocalMockManifest,
  loadStaticQuestionsForTier,
  loadStaticSubjectBank,
  setBuiltInContentSuppression,
  subscribeBuiltInContentSuppression,
} from './questionService';

test('built-in content suppression clears static question bank and mock manifest cleanly and restores on toggle', async () => {
  // Reset clean baseline
  setBuiltInContentSuppression({ disableQuestionBank: false, disableMockTests: false });
  assert.deepEqual(getBuiltInContentSuppression(), {
    disableQuestionBank: false,
    disableMockTests: false,
  });

  // In-memory RICH_PASSAGE_DI_QUESTIONS are returned when question bank is active
  const activeQuestions = await loadStaticQuestionsForTier('tier1', 'all');
  assert.ok(activeQuestions.length > 0, 'Expected built-in rich questions when not suppressed');

  // Subscribe to suppression transitions
  const events: Array<{ disableQuestionBank: boolean; disableMockTests: boolean }> = [];
  const unsub = subscribeBuiltInContentSuppression((state) => {
    events.push(state);
  });

  // Suppress both built-in question bank and mock tests
  setBuiltInContentSuppression({ disableQuestionBank: true, disableMockTests: true });
  assert.equal(events.length, 1);
  assert.deepEqual(events[0], { disableQuestionBank: true, disableMockTests: true });

  const suppressedTier1 = await loadStaticQuestionsForTier('tier1', 'all');
  const suppressedQuant = await loadStaticSubjectBank('tier1', 'quant');
  const suppressedMocks = await loadLocalMockManifest('all');
  const suppressedDetail = await loadLocalMockDetail('mock_001');

  assert.equal(suppressedTier1.length, 0);
  assert.equal(suppressedQuant.length, 0);
  assert.equal(suppressedMocks.length, 0);
  assert.equal(suppressedDetail, null);

  // Historical attempt lookup with ignoreSuppression still resolves built-in questions safely
  const historyLookup = await loadStaticQuestionsForTier('tier1', 'all', undefined, {
    ignoreSuppression: true,
  });
  assert.ok(historyLookup.length > 0, 'ignoreSuppression should still resolve historical questions');

  // Restore built-in banks
  setBuiltInContentSuppression({ disableQuestionBank: false, disableMockTests: false });
  assert.equal(events.length, 2);
  assert.deepEqual(events[1], { disableQuestionBank: false, disableMockTests: false });

  const restoredQuestions = await loadStaticQuestionsForTier('tier1', 'all');
  assert.ok(restoredQuestions.length > 0, 'Restoring suppression should return built-in questions again');

  unsub();
  setBuiltInContentSuppression({ disableQuestionBank: true });
  assert.equal(events.length, 2, 'Unsubscribed listener must not receive further updates');

  // Leave clean default state
  setBuiltInContentSuppression({ disableQuestionBank: false, disableMockTests: false });
});
