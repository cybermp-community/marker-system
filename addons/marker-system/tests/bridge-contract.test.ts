import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '');
}

const reds = stripComments(readFileSync(resolve(here, '../assets/reds/MarkerSystem.reds'), 'utf8'));
const generated = resolve(here, '../types/generated');
const shared = resolve(here, '../shared');
const sharedRequire = createRequire(resolve(shared, 'package.json'));

function compilerPath(): string {
  return resolve(dirname(sharedRequire.resolve('typescript/package.json')), 'bin/tsc');
}

function names(params: string): string[] {
  return params
    .split(',')
    .map((part) => part.split(':')[0]?.trim() ?? '')
    .filter((name) => name !== '');
}

function redsNames(method: string): string[] {
  const match = new RegExp(`func ${method}\\(([^)]*)\\)`).exec(reds);
  assert.ok(match, `MarkerSystem.${method} is missing from MarkerSystem.reds`);
  return names(match[1] ?? '');
}

function declaredNames(source: string, method: string, where: string): string[] {
  const match = new RegExp(`^[ \\t]+${method}\\(([^)]*)\\)`, 'm').exec(source);
  assert.ok(match, `MarkerSystem.${method} is missing from ${where}`);
  return names(match[1] ?? '');
}

const expected: Record<string, string[]> = {
  Begin: ['id', 'title', 'description', 'icon', 'x', 'y', 'z', 'color'],
  Style: ['id', 'scale', 'rotation', 'distance', 'zoomMin', 'zoomMax', 'surfaceMask', 'durationMs'],
  Distance: ['id', 'world', 'map'],
  Near: ['id', 'world', 'map'],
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
    assert.deepEqual(redsNames(method), order, `MarkerSystem.reds ${method}`);
  }
});

test('the shipped declarations match a fresh emit from the shared realm', (t) => {
  const out = mkdtempSync(resolve(tmpdir(), 'marker-system-types-'));
  t.after(() => rmSync(out, { recursive: true, force: true }));

  execFileSync(process.execPath, [compilerPath(), '-p', 'tsconfig.build.json', '--outDir', out], {
    cwd: shared,
    stdio: 'pipe',
  });

  const files = readdirSync(out, { recursive: true, encoding: 'utf8' }).sort();
  const hint = 'Regenerate with pnpm --dir addons/marker-system/shared run types:emit';
  assert.deepEqual(
    readdirSync(generated, { recursive: true, encoding: 'utf8' }).sort(),
    files,
    hint,
  );
  for (const file of files) {
    if (file.endsWith('.d.ts')) {
      assert.equal(
        readFileSync(resolve(generated, file), 'utf8'),
        readFileSync(resolve(out, file), 'utf8'),
        hint,
      );
    }
  }
});

test('a consumer can compile against the packed addon and its surface mask type', (t) => {
  const consumer = mkdtempSync(resolve(tmpdir(), 'marker-system-consumer-'));
  t.after(() => rmSync(consumer, { recursive: true, force: true }));

  const project = resolve(here, '../../..');
  const requireFromProject = createRequire(resolve(project, 'package.json'));
  const builder = dirname(
    requireFromProject.resolve('@cybermp-community/resource-builder/package.json'),
  );
  const scope = resolve(consumer, 'node_modules/@cybermp-community');
  mkdirSync(scope, { recursive: true });
  const packageDir = resolve(scope, 'marker-system');
  execFileSync(
    process.execPath,
    [resolve(builder, 'dist/cli.js'), 'pack', 'marker-system', '--out', packageDir],
    { cwd: project },
  );

  const manifest = JSON.parse(readFileSync(resolve(packageDir, 'package.json'), 'utf8'));
  assert.deepEqual(
    Object.keys(manifest.exports['.']),
    ['types'],
    'the stock packer exports declarations only; a value export would break imports',
  );

  writeFileSync(resolve(consumer, 'package.json'), '{"type":"module"}\n');
  writeFileSync(
    resolve(consumer, 'index.ts'),
    "import type { MarkerSurface, MarkerSystem } from '@cybermp-community/marker-system';\n" +
      'declare const markers: MarkerSystem;\n' +
      'const surfaces: MarkerSurface = 5;\n' +
      'const version: number = markers.GetVersion();\n' +
      'markers.Style("id", 1, 0, 0, -1, -1, surfaces, 0);\n' +
      'void version;\n',
  );

  for (const [module, resolution] of [
    ['NodeNext', 'NodeNext'],
    ['ESNext', 'Bundler'],
  ]) {
    const result = spawnSync(
      process.execPath,
      [
        compilerPath(),
        '--ignoreConfig',
        '--noEmit',
        '--strict',
        '--module',
        module,
        '--moduleResolution',
        resolution,
        'index.ts',
      ],
      { cwd: consumer, encoding: 'utf8' },
    );
    assert.ifError(result.error);
    assert.equal(result.status, 0, `${resolution}: ${result.stdout}${result.stderr}`);
  }
});

test('REDscript source contract: Style rejects out-of-range masks before writing style', () => {
  const source = readFileSync(resolve(here, '../assets/reds/MarkerRegistry.reds'), 'utf8');
  const style = source.slice(
    source.indexOf('func StyleMarker'),
    source.indexOf('func SetMarkerFlags'),
  );
  const guard = /if surfaceMask < 1 \|\| surfaceMask > 7 \{\s*return false;\s*\};/.exec(style);
  assert.ok(guard, 'Style lost its mask guard');
  assert.ok(guard.index < style.indexOf('record.data.scale ='));
});

test('REDscript source contract: fresh records allow all surfaces without Style', () => {
  const source = readFileSync(resolve(here, '../assets/reds/MarkerRegistry.reds'), 'utf8');
  assert.match(source, /data\.surfaceMask = 7;/);
  assert.match(source, /created\.surfaceMask = 7;/);
});

test('REDscript source contract: controllers gate each surface and excluded map markers cannot be selected', () => {
  const source = readFileSync(resolve(here, '../assets/reds/MarkersPatches.reds'), 'utf8');
  assert.match(source, /as QuestMappinController[\s\S]*?ShowsOn\(1\)/);
  assert.match(source, /as BaseWorldMapMappinController[\s\S]*?ShowsOn\(2\)/);
  assert.match(source, /as BaseMinimapMappinController[\s\S]*?ShowsOn\(4\)/);
  assert.match(
    source,
    /func GetDesiredOpacityAndInteractivity[\s\S]*?!data\.ShowsOn\(2\)[\s\S]*?opacity = 0\.0;\s*interactive = false;/,
  );
  assert.match(source, /func CanSelectMappin[\s\S]*?ShowsOn\(2\)/);
  assert.doesNotMatch(source, /@wrapMethod\(BaseWorldMapMappinController\)\s*\w+ func Update\(/);
});

test('REDscript source contract: the surface predicate matches the mask table', () => {
  const source = readFileSync(resolve(here, '../assets/reds/MarkersData.reds'), 'utf8');
  // REDscript in this dialect has no bitwise operators, so the predicate divides.
  assert.match(
    source,
    /func ShowsOn\(surface: Int32\) -> Bool \{\s*return \(this\.surfaceMask \/ surface\) % 2 == 1;/,
  );
  const names = new Map([
    [1, 'W'],
    [2, 'M'],
    [4, 'n'],
  ]);
  const expected = new Map([
    [1, 'W'],
    [2, 'M'],
    [3, 'WM'],
    [4, 'n'],
    [5, 'Wn'],
    [6, 'Mn'],
    [7, 'WMn'],
  ]);
  for (const [mask, label] of expected) {
    const actual = [...names.keys()]
      .filter((surface) => Math.trunc(mask / surface) % 2 === 1)
      .map((surface) => names.get(surface))
      .join('');
    assert.equal(actual, label, `mask ${mask}`);
  }
});

test('the published types pin the same order', () => {
  const publishedTypes = stripComments(readFileSync(resolve(generated, 'index.d.ts'), 'utf8'));
  for (const [method, order] of Object.entries(expected)) {
    assert.deepEqual(
      declaredNames(publishedTypes, method, 'types/generated/index.d.ts'),
      order,
      `types/generated/index.d.ts ${method}`,
    );
  }
});

test('no bridge method takes more than eight arguments', () => {
  // Measured in game: a 17-argument call crashed the client, one and two
  // argument calls did not. Eight is the old working bridge's ceiling.
  for (const method of Object.keys(expected)) {
    assert.ok(
      redsNames(method).length <= 8,
      `MarkerSystem.${method} takes ${redsNames(method).length} arguments`,
    );
  }
});

test('the contract version is 8', () => {
  assert.match(reds, /func GetVersion\(\) -> Int32 \{\s*return 8;/);
});

test('a repeated Begin clears keyframes and restarts the timeline', () => {
  const system = stripComments(
    readFileSync(resolve(here, '../assets/reds/MarkerRegistry.reds'), 'utf8'),
  );
  const branch = /if IsDefined\(record\) \{([\s\S]*?)record\.data\.title/.exec(system);
  assert.ok(branch, 'BeginMarker lost its update branch');
  assert.match(branch[1] ?? '', /ArrayClear\(record\.data\.keys\)/);
  assert.match(branch[1] ?? '', /record\.data\.startedAt = MarkerRegistry\.NowSeconds\(\)/);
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
