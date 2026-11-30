import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseColor, unpackColor } from '../shared/src/index.ts';

const here = dirname(fileURLToPath(import.meta.url));
const reds = readFileSync(resolve(here, '../assets/reds/MarkersData.reds'), 'utf8');

function body(name: string): string {
  const match = new RegExp(`func ${name}\\(color: Uint32\\) -> Float \\{\\s*return ([^;]+);`).exec(
    reds,
  );
  assert.ok(match, `MarkersColor.${name} is missing`);
  return (match[1] ?? '').replace(/\s+/g, ' ').trim();
}

test('the REDscript unpack reads the packed bytes in contract order', () => {
  assert.equal(body('Red'), 'Cast<Float>((color / 65536u) % 256u) / 255.0');
  assert.equal(body('Green'), 'Cast<Float>((color / 256u) % 256u) / 255.0');
  assert.equal(body('Blue'), 'Cast<Float>(color % 256u) / 255.0');
});

test('the REDscript formulas match unpackColor for real colours', () => {
  const samples = ['#ff8000', '#00ff00', '#0000ff', '#123456', '#ffffff'];
  const redsRed = (color: number) => (Math.trunc(color / 65536) % 256) / 255;
  const redsGreen = (color: number) => (Math.trunc(color / 256) % 256) / 255;
  const redsBlue = (color: number) => (color % 256) / 255;
  for (const hex of samples) {
    const packed = parseColor(hex);
    const expected = unpackColor(packed);
    assert.equal(redsRed(packed), expected.r, `${hex} red`);
    assert.equal(redsGreen(packed), expected.g, `${hex} green`);
    assert.equal(redsBlue(packed), expected.b, `${hex} blue`);
  }
});
