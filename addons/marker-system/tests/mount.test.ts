import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MarkersBridgePort } from '../client/src/client.ts';

function fakeBridge() {
  const calls: string[] = [];
  const bridge: MarkersBridgePort = {
    Begin: () => {
      calls.push('Begin');
      return true;
    },
    Style: () => {
      calls.push('Style');
      return true;
    },
    Flags: () => {
      calls.push('Flags');
      return true;
    },
    Commit: () => {
      calls.push('Commit');
      return true;
    },
    Texture: () => {
      calls.push('Texture');
      return true;
    },
    Paint: () => {
      calls.push('Paint');
      return true;
    },
    Remove: (id) => calls.push(`Remove:${id}`),
    SetVisible: () => calls.push('SetVisible'),
    Clear: () => calls.push('Clear'),
    GetVersion: () => 2,
  };
  return { bridge, calls };
}

function fakeEvents() {
  const handlers = new Map<string, () => void>();
  return {
    events: {
      on(event: 'resourceStop', handler: () => void) {
        handlers.set(event, handler);
      },
    },
    fire(event: 'resourceStop') {
      handlers.get(event)?.();
    },
  };
}

test('mounting without a bridge warns once and returns null', async () => {
  const { mountMarkers } = await import('../client/src/mount.ts');
  const warnings: string[] = [];
  const { events } = fakeEvents();
  assert.equal(
    mountMarkers(undefined, events, (message) => warnings.push(message)),
    null,
  );
  assert.equal(warnings.length, 1);
  assert.match(warnings[0] ?? '', /MarkersBridge/);
});

test('resource stop clears every marker', async () => {
  const { mountMarkers } = await import('../client/src/mount.ts');
  const { bridge, calls } = fakeBridge();
  const { events, fire } = fakeEvents();
  const mounted = mountMarkers(bridge, events, () => undefined);
  assert.ok(mounted);
  mounted.markers.upsert({ id: 'a', x: 0, y: 0, z: 0, icon: 'MappinIcons.GenericDeviceMappin' });
  calls.length = 0;
  fire('resourceStop');
  assert.deepEqual(calls, ['Clear']);
});

test('normalization warnings reach the warn callback', async () => {
  const { mountMarkers } = await import('../client/src/mount.ts');
  const { bridge } = fakeBridge();
  const { events } = fakeEvents();
  const warnings: string[] = [];
  const mounted = mountMarkers(bridge, events, (message) => warnings.push(message));
  assert.ok(mounted);
  mounted.markers.upsert({ id: 'bad', x: 0, y: 0, z: 0, icon: '', scale: -1 });
  assert.equal(warnings.length, 2);
});
