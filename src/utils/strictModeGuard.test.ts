import test from 'node:test';
import assert from 'node:assert/strict';
import {
  shouldRecordStrictViolation,
  STRICT_VIOLATION_DEBOUNCE_MS,
} from './strictModeGuard';

test('shouldRecordStrictViolation debounces paired visibilitychange + blur events from a single tab switch', () => {
  const t0 = 1_700_000_000_000;
  assert.equal(shouldRecordStrictViolation(null, t0), true);
  // Paired window.blur firing 15ms later must NOT double-count
  assert.equal(shouldRecordStrictViolation(t0, t0 + 15), false);
  // Still inside debounce window
  assert.equal(shouldRecordStrictViolation(t0, t0 + STRICT_VIOLATION_DEBOUNCE_MS - 1), false);
  // Separate tab switch after cooldown counts normally
  assert.equal(shouldRecordStrictViolation(t0, t0 + STRICT_VIOLATION_DEBOUNCE_MS), true);
});
