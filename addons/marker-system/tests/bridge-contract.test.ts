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
const declarations = stripComments(readFileSync(resolve(here, '../shared/src/reds.ts'), 'utf8'));
const publishedTypes = stripComments(readFileSync(resolve(here, '../types/index.d.ts'), 'utf8'));
const clientPort = stripComments(readFileSync(resolve(here, '../client/src/client.ts'), 'utf8'));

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
  Flags: ['id', 'loop', 'keyCount', 'throughWalls'],
  Commit: ['id'],
  Paint: ['id', 'color', 'scale', 'rotation'],
  SetKey: ['id', 'index', 'at', 'color', 'scale', 'rotation', 'easing'],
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

test('the shared declarations match the REDscript bridge', () => {
  for (const [method, order] of Object.entries(expected)) {
    if (method === 'Probe') continue;
    assert.deepEqual(
      declaredNames(declarations, method, 'shared/src/reds.ts'),
      order,
      `shared/src/reds.ts ${method}`,
    );
  }
});

test('the published types pin the same order', () => {
  for (const [method, order] of Object.entries(expected)) {
    assert.deepEqual(
      declaredNames(publishedTypes, method, 'types/index.d.ts'),
      order,
      `types/index.d.ts ${method}`,
    );
  }
});

test('the client port sends the arguments in that order', () => {
  for (const method of [
    'Begin',
    'Style',
    'Flags',
    'Commit',
    'Paint',
    'SetKey',
    'Remove',
    'SetVisible',
    'Clear',
  ]) {
    assert.deepEqual(
      declaredNames(clientPort, method, 'client/src/client.ts'),
      expected[method],
      `client/src/client.ts ${method}`,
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

test('the order reader catches a mismatch instead of passing silently', () => {
  assert.throws(() => redsNames('DoesNotExist'));
});
