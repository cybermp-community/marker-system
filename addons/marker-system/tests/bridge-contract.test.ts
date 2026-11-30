import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const reds = readFileSync(resolve(here, '../assets/reds/MarkersBridge.reds'), 'utf8');
const declarations = readFileSync(resolve(here, '../shared/src/reds.ts'), 'utf8');

function count(params: string): number {
  return params
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part !== '').length;
}

function redsArity(name: string): number {
  const match = new RegExp(`func ${name}\\(([^)]*)\\)`).exec(reds);
  assert.ok(match, `MarkersBridge.${name} is missing from MarkersBridge.reds`);
  return count(match[1] ?? '');
}

function declarationArity(name: string): number {
  const match = new RegExp(`\\n  ${name}\\(([^)]*)\\)`).exec(declarations);
  assert.ok(match, `MarkersBridge.${name} is missing from shared/src/reds.ts`);
  return count(match[1] ?? '');
}

const expected = {
  Upsert: 17,
  SetKey: 7,
  Remove: 1,
  SetVisible: 2,
  Clear: 0,
  GetVersion: 0,
  Probe: 0,
};

test('the REDscript bridge keeps the argument counts the port sends', () => {
  const actual = Object.fromEntries(
    Object.keys(expected).map((name) => [name, redsArity(name)] as const),
  );
  assert.deepEqual(actual, expected);
});

test('the published declarations match the REDscript bridge', () => {
  const actual = Object.fromEntries(
    Object.keys(expected).map((name) => [name, declarationArity(name)] as const),
  );
  assert.deepEqual(actual, expected);
});

test('the arity reader catches a mismatch instead of passing silently', () => {
  assert.throws(() => redsArity('DoesNotExist'));
});
