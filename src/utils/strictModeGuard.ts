/**
 * Pure guards for Strict Exam Mode proctoring signals.
 * Prevents double-counting when `visibilitychange (hidden)` and `window.blur`
 * fire back-to-back during a single tab switch.
 */

export const STRICT_VIOLATION_DEBOUNCE_MS = 1_500;

export function shouldRecordStrictViolation(
  lastViolationAtMs: number | null,
  nowMs: number,
  debounceMs: number = STRICT_VIOLATION_DEBOUNCE_MS
): boolean {
  if (lastViolationAtMs === null) return true;
  return nowMs - lastViolationAtMs >= Math.max(0, debounceMs);
}
