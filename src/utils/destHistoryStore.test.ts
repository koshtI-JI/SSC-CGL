import test from 'node:test';
import assert from 'node:assert/strict';
import {
  loadDestSimulatorHistory,
  saveDestSimulatorRecord,
  shouldAutoSubmitDestTyping,
} from './destHistoryStore';
import type { StorageLike } from './localFallbackStore';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test('shouldAutoSubmitDestTyping only auto-submits on timer expiry, never before', () => {
  assert.equal(shouldAutoSubmitDestTyping(900), false);
  assert.equal(shouldAutoSubmitDestTyping(1), false);
  assert.equal(shouldAutoSubmitDestTyping(0), true);
  assert.equal(shouldAutoSubmitDestTyping(-5), true);
});

test('DEST and Computer Knowledge records persist per student and sort newest-first', () => {
  const storage = createMemoryStorage();

  saveDestSimulatorRecord(
    {
      id: 'dest_1',
      uid: 'damini_01',
      kind: 'dest',
      passageId: 'dest_p1',
      passageTitle: 'Digital Governance',
      keyDepressions: 2040,
      correctChars: 2010,
      errorCount: 30,
      accuracy: 98.53,
      errorPercentage: 1.47,
      grossWpm: 34.0,
      netWpm: 33.5,
      qualified: true,
      elapsedSec: 720,
      completedAtMs: 1_700_000_000_000,
    },
    storage
  );

  saveDestSimulatorRecord(
    {
      id: 'comp_1',
      uid: 'damini_01',
      kind: 'computer_knowledge',
      score: 45,
      maxScore: 60,
      correctCount: 16,
      wrongCount: 3,
      unattemptedCount: 1,
      accuracy: 84.21,
      qualifyingPassed: true,
      elapsedSec: 410,
      completedAtMs: 1_700_000_500_000,
    },
    storage
  );

  const loaded = loadDestSimulatorHistory('damini_01', storage);
  assert.equal(loaded.length, 2);
  assert.equal(loaded[0].id, 'comp_1');
  assert.equal(loaded[1].id, 'dest_1');

  // Student isolation: demo_123 must not see damini_01 history
  assert.equal(loadDestSimulatorHistory('demo_123', storage).length, 0);
});

test('loadDestSimulatorHistory handles corrupted JSON gracefully', () => {
  const storage = createMemoryStorage();
  storage.setItem('getcgl_dest_history_v1_damini_01', '{broken-json');
  assert.deepEqual(loadDestSimulatorHistory('damini_01', storage), []);
});
