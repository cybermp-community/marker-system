import assert from 'node:assert/strict';
import { test } from 'node:test';
import { easingValue } from '../shared/src/index.ts';

test('every easing starts at 0 and ends at 1', () => {
  for (const easing of [0, 1, 2, 3, 4, 5] as const) {
    assert.equal(easingValue(easing, 0), 0);
    assert.equal(easingValue(easing, 1), 1);
  }
});

test('easeIn sits below linear and easeOut above it at the midpoint', () => {
  assert.ok(easingValue(1, 0.5) < 0.5);
  assert.ok(easingValue(2, 0.5) > 0.5);
  assert.equal(easingValue(0, 0.5), 0.5);
});

test('step holds 0 until the end', () => {
  assert.equal(easingValue(5, 0.99), 0);
  assert.equal(easingValue(5, 1), 1);
});

test('easing stays monotonic', () => {
  for (const easing of [0, 1, 2, 3, 4, 5] as const) {
    let previous = -1;
    for (let i = 0; i <= 100; i++) {
      const value = easingValue(easing, i / 100);
      assert.ok(value >= previous, `easing ${easing} went backwards at ${i}`);
      previous = value;
    }
  }
});

test('easing clamps out-of-range input', () => {
  assert.equal(easingValue(1, -1), 0);
  assert.equal(easingValue(1, 2), 1);
});
