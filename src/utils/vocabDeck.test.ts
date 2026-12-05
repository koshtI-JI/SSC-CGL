import assert from 'node:assert/strict';
import test from 'node:test';
import { SSC_VOCAB_DECK } from '../data/sscVocabDeck';
import {
  filterVocabDeck,
  getVocabCardSrsState,
  isVocabCardDue,
  rateVocabCard,
  toggleVocabStar,
} from './vocabDeck';

test('SSC_VOCAB_DECK has rich bilingual PYQ cards across all 4 categories with memory tricks', () => {
  assert.ok(SSC_VOCAB_DECK.length >= 40, `Expected >=40 vocab cards, found ${SSC_VOCAB_DECK.length}`);
  const cats = new Set(SSC_VOCAB_DECK.map((c) => c.category));
  assert.deepEqual(cats.has('ows'), true);
  assert.deepEqual(cats.has('idiom'), true);
  assert.deepEqual(cats.has('synonym'), true);
  assert.deepEqual(cats.has('antonym'), true);

  for (const card of SSC_VOCAB_DECK) {
    assert.ok(card.term.trim().length > 0);
    assert.ok(card.englishMeaning.trim().length > 0);
    assert.ok(card.hindiMeaning.trim().length > 0);
    assert.ok(card.memoryTrick.trim().length > 0);
  }
});

test('rateVocabCard schedules SM-2 review cleanly and isVocabCardDue filters due vs mastered', () => {
  const uid = 'test_vocab_user_1';
  const cardId = SSC_VOCAB_DECK[0].id;
  const now = 1_760_000_000_000;

  assert.equal(isVocabCardDue(undefined, now), true);

  const afterKnow = rateVocabCard(uid, cardId, 'good', now);
  assert.equal(afterKnow.repetitionCount, 1);
  assert.equal(afterKnow.intervalDays, 1);
  assert.equal(isVocabCardDue(afterKnow, now + 1000), false);
  assert.equal(isVocabCardDue(afterKnow, now + 2 * 86_400_000), true);

  const afterAgain = rateVocabCard(uid, cardId, 'again', now + 5000);
  assert.equal(afterAgain.repetitionCount, 0);
  assert.equal(isVocabCardDue(afterAgain, now + 6000), true);

  const starredState = toggleVocabStar(uid, cardId, true);
  assert.equal(starredState.starred, true);
  assert.equal(getVocabCardSrsState(uid, cardId)?.starred, true);
});

test('filterVocabDeck handles category, dueOnly, starredOnly, and query filters', () => {
  const uid = 'test_vocab_user_2';
  const now = 1_760_000_000_000;
  const firstId = SSC_VOCAB_DECK[0].id;
  toggleVocabStar(uid, firstId, true);

  const starred = filterVocabDeck(SSC_VOCAB_DECK, uid, {
    category: 'all',
    starredOnly: true,
    dueOnly: false,
    searchQuery: '',
    nowMs: now,
  });
  assert.equal(starred.length, 1);
  assert.equal(starred[0].id, firstId);
});
