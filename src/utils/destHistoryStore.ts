/**
 * Persistent local storage for SSC CGL Tier-II DEST Typing & Computer Knowledge attempts.
 * Keeps student skill-test scores across reloads without violating Firestore `attempts` rules
 * (which require `exists(/databases/.../tests/{testId})`).
 */

import type { StorageLike } from './localFallbackStore';

export interface DestTypingHistoryRecord {
  id: string;
  uid: string;
  kind: 'dest';
  passageId: string;
  passageTitle: string;
  keyDepressions: number;
  correctChars: number;
  errorCount: number;
  accuracy: number;
  errorPercentage: number;
  grossWpm: number;
  netWpm: number;
  qualified: boolean;
  elapsedSec: number;
  completedAtMs: number;
}

export interface ComputerQuizHistoryRecord {
  id: string;
  uid: string;
  kind: 'computer_knowledge';
  score: number;
  maxScore: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  accuracy: number;
  qualifyingPassed: boolean;
  elapsedSec: number;
  completedAtMs: number;
}

export type DestSimulatorHistoryRecord = DestTypingHistoryRecord | ComputerQuizHistoryRecord;

const DEST_HISTORY_PREFIX = 'getcgl_dest_history_v1_';
const MAX_HISTORY_RECORDS = 100;

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) return storage;
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    // Ignore storage unavailability
  }
  return null;
}

export function getDestHistoryStorageKey(uid: string): string {
  return `${DEST_HISTORY_PREFIX}${uid.trim() || 'guest'}`;
}

export function shouldAutoSubmitDestTyping(secondsLeft: number): boolean {
  return secondsLeft <= 0;
}

export function loadDestSimulatorHistory(
  uid: string,
  storage?: StorageLike | null
): DestSimulatorHistoryRecord[] {
  const store = resolveStorage(storage);
  if (!store || !uid.trim()) return [];
  try {
    const raw = store.getItem(getDestHistoryStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is DestSimulatorHistoryRecord =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as { id?: unknown }).id === 'string' &&
          ((item as { kind?: unknown }).kind === 'dest' ||
            (item as { kind?: unknown }).kind === 'computer_knowledge') &&
          typeof (item as { completedAtMs?: unknown }).completedAtMs === 'number'
      )
      .sort((a, b) => b.completedAtMs - a.completedAtMs);
  } catch {
    return [];
  }
}

export function saveDestSimulatorRecord(
  record: DestSimulatorHistoryRecord,
  storage?: StorageLike | null
): DestSimulatorHistoryRecord[] {
  const existing = loadDestSimulatorHistory(record.uid, storage);
  const deduped = existing.filter((item) => item.id !== record.id);
  const next = [record, ...deduped]
    .sort((a, b) => b.completedAtMs - a.completedAtMs)
    .slice(0, MAX_HISTORY_RECORDS);
  const store = resolveStorage(storage);
  if (store) {
    try {
      store.setItem(getDestHistoryStorageKey(record.uid), JSON.stringify(next));
    } catch {
      // Non-fatal if browser storage quota is full
    }
  }
  return next;
}
