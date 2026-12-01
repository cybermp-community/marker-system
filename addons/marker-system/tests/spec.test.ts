import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeSpec } from '../shared/src/index.ts';

const base = { id: 'a', x: 1, y: 2, z: 3, icon: 'MappinIcons.GenericDeviceMappin' };

test('normalizeSpec fills the documented defaults', () => {
  const n = normalizeSpec(base);
  assert.equal(n.surfaceMask, 7);
  assert.equal(n.color, 0xffffffff);
  assert.equal(n.scale, 1);
  assert.equal(n.rotation, 0);
  assert.equal(n.distance, 100);
  assert.equal(n.throughWalls, false);
  assert.equal(n.zoomMin, -1);
  assert.equal(n.zoomMax, -1);
  assert.deepEqual(n.keys, []);
  assert.deepEqual(n.warnings, []);
});

test('normalizeSpec maps surfaces to a bit mask', () => {
  assert.equal(normalizeSpec({ ...base, surfaces: { world: true } }).surfaceMask, 1);
  assert.equal(normalizeSpec({ ...base, surfaces: { map: true } }).surfaceMask, 2);
  assert.equal(normalizeSpec({ ...base, surfaces: { minimap: true } }).surfaceMask, 4);
  assert.equal(normalizeSpec({ ...base, surfaces: {} }).surfaceMask, 0);
});

test('normalizeSpec inherits keyframe fields from the previous key', () => {
  const n = normalizeSpec({
    ...base,
    color: '#ff0000',
    timeline: {
      durationMs: 1000,
      keys: [{ at: 0 }, { at: 0.5, scale: 2 }, { at: 1, rotation: 3 }],
    },
  });
  assert.equal(n.keys.length, 3);
  assert.equal(n.keys[1].color, 0xffff0000);
  assert.equal(n.keys[1].scale, 2);
  assert.equal(n.keys[2].scale, 2);
  assert.equal(n.keys[2].rotation, 3);
  assert.equal(n.durationMs, 1000);
  assert.equal(n.loop, true);
});

test('normalizeSpec falls back on bad numbers and records a warning', () => {
  const n = normalizeSpec({ ...base, scale: 0 });
  assert.equal(n.scale, 1);
  assert.equal(n.warnings.length, 1);
  assert.match(n.warnings[0], /scale/);
});

test('normalizeSpec keeps an empty timeline inert', () => {
  const n = normalizeSpec({ ...base, timeline: { durationMs: 0, keys: [] } });
  assert.deepEqual(n.keys, []);
  assert.equal(n.durationMs, 0);
  assert.equal(n.warnings.length, 1);
});

test('normalizeSpec substitutes a fallback icon when the icon is empty', () => {
  const n = normalizeSpec({ ...base, icon: '   ' });
  assert.equal(n.icon, 'MappinIcons.GenericDeviceMappin');
  assert.equal(n.warnings.length, 1);
  assert.match(n.warnings[0], /icon/);
});

test('a single keyframe leaves the marker static at its base values', () => {
  const n = normalizeSpec({
    ...base,
    color: '#ff0000',
    timeline: { durationMs: 1000, keys: [{ at: 0, scale: 2 }] },
  });
  assert.deepEqual(n.keys, []);
  assert.equal(n.durationMs, 0);
  assert.equal(n.scale, 1);
  assert.equal(n.warnings.length, 1);
  assert.match(n.warnings[0], /single keyframe|inert/);
});

test('keyframe positions are clamped and non-positive scales fall back', () => {
  const n = normalizeSpec({
    ...base,
    timeline: { durationMs: 100, keys: [{ at: -1, scale: 0 }, { at: 2 }] },
  });
  assert.equal(n.keys[0]?.at, 0);
  assert.equal(n.keys[0]?.scale, 1);
  assert.equal(n.keys[1]?.at, 1);
  assert.ok(n.warnings.length >= 2);
});
