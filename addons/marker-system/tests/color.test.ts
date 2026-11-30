import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseColor } from '../shared/src/index.ts';

test('parseColor packs #rrggbb as (a<<24)|(r<<16)|(g<<8)|b', () => {
  assert.equal(parseColor('#ff8000'), 0xffff8000);
  assert.equal(parseColor('#FFFFFFFF'), 0xffffffff);
});

test('parseColor expands #rgb and reads #rrggbbaa', () => {
  assert.equal(parseColor('#f80'), 0xffff8800);
  assert.equal(parseColor('#ff800080'), 0x80ff8000);
});

test('parseColor returns 0 for junk instead of throwing', () => {
  assert.equal(parseColor('zz'), 0);
  assert.equal(parseColor('red'), 0);
  assert.equal(parseColor('#gggggg'), 0);
  assert.equal(parseColor(''), 0);
});
