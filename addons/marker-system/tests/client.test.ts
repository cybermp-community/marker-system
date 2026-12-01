import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MarkersBridgePort } from '../client/src/index.ts';
import { createMarkers } from '../client/src/index.ts';
import type { MarkerSpec } from '../shared/src/index.ts';

type Call = [string, ...unknown[]];

function fakePort() {
  const calls: Call[] = [];
  const port: MarkersBridgePort = {
    Begin: (...args) => {
      calls.push(['Begin', ...args] as Call);
      return true;
    },
    Style: (...args) => {
      calls.push(['Style', ...args] as Call);
      return true;
    },
    Flags: (...args) => {
      calls.push(['Flags', ...args] as Call);
      return true;
    },
    Commit: (id) => {
      calls.push(['Commit', id]);
      return true;
    },
    Paint: (...args) => {
      calls.push(['Paint', ...args] as Call);
      return true;
    },
    SetKey: (...args) => {
      calls.push(['SetKey', ...args] as Call);
    },
    Remove: (id) => {
      calls.push(['Remove', id]);
    },
    SetVisible: (id, visible) => {
      calls.push(['SetVisible', id, visible]);
    },
    Clear: () => {
      calls.push(['Clear']);
    },
    GetVersion: () => 2,
  };
  return { port, calls };
}

const spec: MarkerSpec = {
  id: 'cap-1',
  x: 10,
  y: 20,
  z: 30,
  icon: 'MappinIcons.GenericDeviceMappin',
  title: 'Capture point',
  description: 'Hold the zone',
  color: '#ff0000',
  scale: 1.5,
  timeline: {
    durationMs: 500,
    keys: [
      { at: 0, scale: 1 },
      { at: 1, scale: 2, easing: 3 },
    ],
  },
};

test('upsert sends Begin with the contract argument order', () => {
  const { port, calls } = fakePort();
  createMarkers(port).upsert(spec);
  assert.deepEqual(calls[0], [
    'Begin',
    'cap-1',
    'Capture point',
    'Hold the zone',
    'MappinIcons.GenericDeviceMappin',
    10,
    20,
    30,
    0xffff0000,
  ]);
});

test('upsert stages style, flags, commit and the keys in order', () => {
  const { port, calls } = fakePort();
  createMarkers(port).upsert(spec);
  assert.deepEqual(calls[1], ['Style', 'cap-1', 1.5, 0, 100, -1, -1, 7, 500]);
  assert.deepEqual(calls[2], ['Flags', 'cap-1', true, 2, false]);
  assert.deepEqual(calls[3], ['Commit', 'cap-1']);
  assert.deepEqual(calls[4], ['SetKey', 'cap-1', 0, 0, 0xffff0000, 1, 0, 0]);
  assert.deepEqual(calls[5], ['SetKey', 'cap-1', 1, 1, 0xffff0000, 2, 0, 3]);
});

test('a repeated upsert of the same declaration sends nothing', () => {
  const { port, calls } = fakePort();
  const markers = createMarkers(port);
  markers.upsert(spec);
  const before = calls.length;
  markers.upsert(spec);
  assert.equal(calls.length, before);
});

test('changing only the colour restages the marker and its keys', () => {
  const { port, calls } = fakePort();
  const markers = createMarkers(port);
  markers.upsert(spec);
  calls.length = 0;
  markers.update('cap-1', { color: '#00ff00' });
  assert.equal(calls.filter(([name]) => name === 'Begin').length, 1);
  assert.equal(calls.filter(([name]) => name === 'Commit').length, 1);
  assert.equal(calls.filter(([name]) => name === 'SetKey').length, 2);
  assert.equal(calls[0]?.[8], 0xff00ff00);
});

test('upsert keeps the marker hidden when setVisible(false) came first', () => {
  const { port, calls } = fakePort();
  const markers = createMarkers(port);
  markers.upsert(spec);
  markers.setVisible('cap-1', false);
  calls.length = 0;
  markers.update('cap-1', { color: '#0000ff' });
  assert.equal(calls.filter(([name]) => name === 'SetVisible').length, 0);
});

test('setVisible only sends a command when the state changes', () => {
  const { port, calls } = fakePort();
  const markers = createMarkers(port);
  markers.upsert(spec);
  calls.length = 0;
  markers.setVisible('cap-1', false);
  markers.setVisible('cap-1', false);
  assert.deepEqual(calls, [['SetVisible', 'cap-1', false]]);
});

test('remove sends one Remove and a later upsert recreates the marker', () => {
  const { port, calls } = fakePort();
  const markers = createMarkers(port);
  markers.upsert(spec);
  markers.remove('cap-1');
  assert.deepEqual(calls.at(-1), ['Remove', 'cap-1']);
  calls.length = 0;
  markers.upsert(spec);
  assert.equal(calls[0]?.[0], 'Begin');
});

test('update of an unknown id behaves like upsert', () => {
  const { port, calls } = fakePort();
  createMarkers(port).update('cap-1', spec);
  assert.equal(calls[0]?.[0], 'Begin');
});

test('clear sends one Clear and forgets every marker', () => {
  const { port, calls } = fakePort();
  const markers = createMarkers(port);
  markers.upsert(spec);
  calls.length = 0;
  markers.clear();
  markers.upsert(spec);
  assert.deepEqual(calls[0], ['Clear']);
  assert.equal(calls[1]?.[0], 'Begin');
});

test('upsert reports warnings instead of throwing', () => {
  const { port } = fakePort();
  const warnings: string[] = [];
  createMarkers(port, (messages) => warnings.push(...messages)).upsert({
    id: 'bad',
    x: 0,
    y: 0,
    z: 0,
    icon: '',
    scale: -1,
  });
  assert.equal(warnings.length, 2);
});

test('a no-op upsert does not repeat warnings', () => {
  const { port } = fakePort();
  const warnings: string[] = [];
  const markers = createMarkers(port, (messages) => warnings.push(...messages));
  const bad = { id: 'no-icon', x: 0, y: 0, z: 0, icon: '' };
  markers.upsert(bad);
  const seen = warnings.length;
  assert.ok(seen > 0);
  markers.upsert(bad);
  assert.equal(warnings.length, seen);
});

test('the ticker paints an animated marker and stops at the same value', () => {
  const { port, calls } = fakePort();
  let clock = 0;
  const markers = createMarkers(port, undefined, { now: () => clock, intervalMs: 0 });
  markers.upsert(spec);
  calls.length = 0;

  markers.tick();
  assert.equal(calls.filter(([name]) => name === 'Paint').length, 1);
  const painted = calls.find(([name]) => name === 'Paint');
  assert.equal(painted?.[1], 'cap-1');
  assert.equal(painted?.[3], 1); // scale at t=0

  const before = calls.length;
  markers.tick();
  assert.equal(calls.length, before, 'same phase must not repaint');

  clock = 250; // half the 500ms timeline: scale 1 -> 2 with easeInOut
  markers.tick();
  const mid = calls.filter(([name]) => name === 'Paint').at(-1);
  assert.ok(typeof mid?.[3] === 'number' && (mid[3] as number) > 1.4 && (mid[3] as number) < 1.6);
  markers.dispose();
});

test('a static marker is never painted', () => {
  const { port, calls } = fakePort();
  const markers = createMarkers(port, undefined, { now: () => 0, intervalMs: 0 });
  markers.upsert({ id: 'still', x: 0, y: 0, z: 0, icon: 'MappinIcons.GenericDeviceMappin' });
  calls.length = 0;
  markers.tick();
  assert.equal(calls.length, 0);
  markers.dispose();
});
