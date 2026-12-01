import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const tweaks = readFileSync(resolve(here, '../assets/tweaks/markers.yaml'), 'utf8');

/**
 * Every zoom level the world map has. A level whose record omits the filter
 * group hides every marker of this addon at that zoom, so the list has to stay
 * complete; the names and zoom values were read from `WorldMap.DefaultSettings`
 * in game.
 */
const ZOOM_LEVELS = [
  'Districts',
  'SubDistricts',
  'Important',
  'Vendors',
  'AllMappins',
  'ExtraMappins',
];

test('every world map zoom level lists the marker filter group', () => {
  for (const level of ZOOM_LEVELS) {
    const pattern = new RegExp(
      `^WorldMap\\.ZoomLevel${level}\\.mappinFilterGroups:[^\\n]*\\n\\s*- !append-once WorldMap\\.MarkersFilterGroup$`,
      'm',
    );
    assert.match(
      tweaks,
      pattern,
      `WorldMap.ZoomLevel${level} does not list WorldMap.MarkersFilterGroup`,
    );
  }
});

test('the marker filter group is registered in the custom filter list', () => {
  assert.match(
    tweaks,
    /^WorldMap\.WorldMapCustomFiltersList\.list:\s*\n\s*- !append-once WorldMap\.MarkersFilterGroup$/m,
  );
});
