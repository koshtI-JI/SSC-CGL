import type { VocabCardEntry, VocabCategory } from '../data/sscVocabDeck';
import { computeNextSrsSchedule, isRevisionDueNow, type SrsReviewQuality } from './studyCoach';

export interface VocabSrsState {
  cardId: string;
  nextReviewAtMs: number;
  intervalDays: number;
  easeFactor: number;
  repetitionCount: number;
  lastReviewedAtMs: number | null;
  starred: boolean;
}

const VOCAB_SRS_STORAGE_PREFIX = 'getcgl_vocab_srs_v1_';
const memoryVocabSrs = new Map<string, Record<string, VocabSrsState>>();

function loadVocabSrsMap(uid: string): Record<string, VocabSrsState> {
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(`${VOCAB_SRS_STORAGE_PREFIX}${uid}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, VocabSrsState>;
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Ignore storage error
    }
  }
  return { ...(memoryVocabSrs.get(uid) ?? {}) };
}

function saveVocabSrsMap(uid: string, map: Record<string, VocabSrsState>): void {
  memoryVocabSrs.set(uid, map);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(`${VOCAB_SRS_STORAGE_PREFIX}${uid}`, JSON.stringify(map));
    } catch {
      // Ignore storage quota issues
    }
  }
}

export function getVocabCardSrsState(uid: string, cardId: string): VocabSrsState | undefined {
  return loadVocabSrsMap(uid)[cardId];
}

export function getAllVocabSrsStates(uid: string): Record<string, VocabSrsState> {
  return loadVocabSrsMap(uid);
}

export function clearVocabSrsForUser(uid: string): void {
  memoryVocabSrs.delete(uid);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(`${VOCAB_SRS_STORAGE_PREFIX}${uid}`);
    } catch {
      // Ignore storage errors
    }
  }
}

export function isVocabCardDue(state: VocabSrsState | undefined, nowMs = Date.now()): boolean {
  if (!state) return true;
  return isRevisionDueNow({ mastered: false, nextReviewAtMs: state.nextReviewAtMs }, nowMs);
}

export function rateVocabCard(
  uid: string,
  cardId: string,
  quality: SrsReviewQuality,
  nowMs = Date.now()
): VocabSrsState {
  const map = loadVocabSrsMap(uid);
  const prev = map[cardId];
  const nextSchedule = computeNextSrsSchedule(
    {
      intervalDays: prev?.intervalDays,
      easeFactor: prev?.easeFactor,
      repetitionCount: prev?.repetitionCount,
    },
    quality,
    nowMs
  );
  const next: VocabSrsState = {
    cardId,
    nextReviewAtMs: quality === 'again' ? nowMs : nextSchedule.nextReviewAtMs,
    intervalDays: nextSchedule.intervalDays,
    easeFactor: nextSchedule.easeFactor,
    repetitionCount: nextSchedule.repetitionCount,
    lastReviewedAtMs: nowMs,
    starred: Boolean(prev?.starred),
  };
  map[cardId] = next;
  saveVocabSrsMap(uid, map);
  return next;
}

export function toggleVocabStar(uid: string, cardId: string, forced?: boolean): VocabSrsState {
  const map = loadVocabSrsMap(uid);
  const prev = map[cardId];
  const nextStarred = typeof forced === 'boolean' ? forced : !Boolean(prev?.starred);
  const next: VocabSrsState = {
    cardId,
    nextReviewAtMs: prev?.nextReviewAtMs ?? 0,
    intervalDays: prev?.intervalDays ?? 0,
    easeFactor: prev?.easeFactor ?? 2.5,
    repetitionCount: prev?.repetitionCount ?? 0,
    lastReviewedAtMs: prev?.lastReviewedAtMs ?? null,
    starred: nextStarred,
  };
  map[cardId] = next;
  saveVocabSrsMap(uid, map);
  return next;
}

export function filterVocabDeck(
  deck: VocabCardEntry[],
  uid: string,
  opts: {
    category: 'all' | VocabCategory;
    dueOnly: boolean;
    starredOnly: boolean;
    searchQuery: string;
    nowMs?: number;
  }
): VocabCardEntry[] {
  const map = loadVocabSrsMap(uid);
  const nowMs = opts.nowMs ?? Date.now();
  const q = opts.searchQuery.trim().toLowerCase();

  return deck.filter((card) => {
    if (opts.category !== 'all' && card.category !== opts.category) return false;
    const st = map[card.id];
    if (opts.starredOnly && !st?.starred) return false;
    if (opts.dueOnly && !isVocabCardDue(st, nowMs)) return false;
    if (q) {
      const hay = `${card.term} ${card.englishMeaning} ${card.hindiMeaning} ${card.synonymAntonymHint} ${card.memoryTrick}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function summarizeVocabProgress(
  deck: VocabCardEntry[],
  uid: string,
  nowMs = Date.now()
): { total: number; dueCount: number; masteredCount: number; starredCount: number } {
  const map = loadVocabSrsMap(uid);
  let dueCount = 0;
  let masteredCount = 0;
  let starredCount = 0;
  for (const card of deck) {
    const st = map[card.id];
    if (isVocabCardDue(st, nowMs)) dueCount += 1;
    if ((st?.repetitionCount ?? 0) >= 2 && !isVocabCardDue(st, nowMs)) masteredCount += 1;
    if (st?.starred) starredCount += 1;
  }
  return { total: deck.length, dueCount, masteredCount, starredCount };
}
