import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '');
}

const reds = stripComments(
  readFileSync(resolve(here, '../assets/reds/MarkersBridge.reds'), 'utf8'),
);
const publishedTypes = stripComments(readFileSync(resolve(here, '../shared/src/index.ts'), 'utf8'));

function names(params: string): string[] {
  return params
    .split(',')
    .map((part) => part.split(':')[0]?.trim() ?? '')
    .filter((name) => name !== '');
}

function redsNames(method: string): string[] {
  const match = new RegExp(`func ${method}\\(([^)]*)\\)`).exec(reds);
  assert.ok(match, `MarkersBridge.${method} is missing from MarkersBridge.reds`);
  return names(match[1] ?? '');
}

function declaredNames(source: string, method: string, where: string): string[] {
  const match = new RegExp(`\\n  ${method}\\(([^)]*)\\)`).exec(source);
  assert.ok(match, `MarkersBridge.${method} is missing from ${where}`);
  return names(match[1] ?? '');
}

const expected: Record<string, string[]> = {
  Begin: ['id', 'title', 'description', 'icon', 'x', 'y', 'z', 'color'],
  Style: ['id', 'scale', 'rotation', 'distance', 'zoomMin', 'zoomMax', 'surfaceMask', 'durationMs'],
  Flags: ['id', 'loop', 'throughWalls'],
  Commit: ['id'],
  Texture: ['id', 'name'],
  Key: ['id', 'at', 'color', 'scale', 'rotation', 'easing'],
  Paint: ['id', 'color', 'scale', 'rotation'],
  Remove: ['id'],
  SetVisible: ['id', 'visible'],
  Clear: [],
  GetVersion: [],
  Probe: [],
};

test('the REDscript bridge matches the contract argument lists', () => {
  for (const [method, order] of Object.entries(expected)) {
    assert.deepEqual(redsNames(method), order, `MarkersBridge.reds ${method}`);
  }
});

test('the published types are the shared declarations', () => {
  const types = stripComments(readFileSync(resolve(here, '../types/index.d.ts'), 'utf8'));
  assert.match(types, /export \* from '\.\.\/shared\/src\/index';/);
});

test('the published types pin the same order', () => {
  for (const [method, order] of Object.entries(expected)) {
    assert.deepEqual(
      declaredNames(publishedTypes, method, 'types/index.d.ts'),
      order,
      `shared/src/index.ts ${method}`,
    );
  }
});

test('no bridge method takes more than eight arguments', () => {
  // Measured in game: a 17-argument call crashed the client, one and two
  // argument calls did not. Eight is the old working bridge's ceiling.
  for (const method of Object.keys(expected)) {
    assert.ok(
      redsNames(method).length <= 8,
      `MarkersBridge.${method} takes ${redsNames(method).length} arguments`,
    );
  }
});

test('the contract version is 5', () => {
  assert.match(reds, /func GetVersion\(\) -> Int32 \{\s*return 5;/);
});

test('a repeated Begin clears keyframes and restarts the timeline', () => {
  const system = stripComments(
    readFileSync(resolve(here, '../assets/reds/MarkersSystem.reds'), 'utf8'),
  );
  const branch = /if IsDefined\(record\) \{([\s\S]*?)record\.data\.title/.exec(system);
  assert.ok(branch, 'BeginMarker lost its update branch');
  assert.match(branch[1] ?? '', /ArrayClear\(record\.data\.keys\)/);
  assert.match(branch[1] ?? '', /record\.data\.startedAt = MarkersSystem\.NowSeconds\(\)/);
});

test('the sampler clamps the phase into the keyed range', () => {
  const data = stripComments(
    readFileSync(resolve(here, '../assets/reds/MarkersData.reds'), 'utf8'),
  );
  assert.match(data, /if t < from\.at \{\s*t = from\.at;/);
  assert.match(data, /if t > to\.at \{\s*t = to\.at;/);
});

test('the order reader catches a mismatch instead of passing silently', () => {
  assert.throws(() => redsNames('DoesNotExist'));
});
