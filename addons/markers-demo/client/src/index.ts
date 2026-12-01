/**
 * Test driver for the markers addon. It does not import `markers`: every call
 * goes through `mp.game.MarkersBridge`, which is the public contract.
 *
 * The points are the Heywood capture points from the old gamemode config, so
 * the world map is inspected at a place that is actually on the map.
 */
const POINT_1 = { x: -1907.05, y: -986.437, z: 8.6 };

const POINT_COORDS: { id: string; x: number; y: number; z: number }[] = [
  { id: 'pt-glen-1', ...POINT_1 },
  { id: 'pt-glen-2', x: -1793.944, y: -1283.508, z: 22.9 },
  { id: 'pt-glen-3', x: -1503.666, y: -1090.189, z: 9.4 },
  { id: 'pt-glen-4', x: -1720.856, y: -364.657, z: -10.9 },
  { id: 'pt-vista', x: -894.576, y: -338.96, z: 16.0 },
];

const POINT_COLORS = [0xff00ffff, 0xffff0000, 0xff00ff00, 0xff0000ff, 0xffff8000];

// Teleport to the first capture point after the markers are in, so the 3D and
// minimap surfaces can be checked where the map is inspected.
const ENABLE_SPAWN = true;

/**
 * The demo drives animation the way a consumer does: a timer computes the
 * current value and calls `Paint`. The addon keeps no timer of its own for
 * callers that use the bridge directly.
 */
function startAnimation(bridge: NonNullable<typeof mp.game.MarkersBridge>): void {
  const start = Date.now();
  const animated = markers.filter((marker) => marker.keys.length > 0);
  setInterval(() => {
    const now = Date.now() - start;
    for (const marker of animated) {
      const t = marker.durationMs > 0 ? (now % marker.durationMs) / marker.durationMs : 0;
      const from =
        marker.keys[Math.max(0, Math.floor(t * marker.keys.length) - 1)] ?? marker.keys[0];
      const to =
        marker.keys[
          Math.min(marker.keys.length - 1, Math.max(0, Math.floor(t * marker.keys.length)))
        ] ?? marker.keys[0];
      if (!from || !to) continue;
      const span = to.at - from.at;
      const local = span > 0 ? Math.min(1, Math.max(0, (t - from.at) / span)) : 0;
      const scale =
        (from.scale ?? marker.scale ?? 1) +
        ((to.scale ?? from.scale ?? 1) - (from.scale ?? marker.scale ?? 1)) * local;
      const rotation =
        (from.rotation ?? 0) + ((to.rotation ?? from.rotation ?? 0) - (from.rotation ?? 0)) * local;
      bridge.Paint(marker.id, to.color ?? from.color ?? marker.color, scale, rotation);
    }
  }, 100);
}

const ICON = 'MappinIcons.GenericDeviceMappin';
const SURFACE_MASK = 7;

interface DemoKey {
  at: number;
  color?: number;
  scale?: number;
  rotation?: number;
  easing?: number;
}

interface DemoMarker {
  id: string;
  title: string;
  description?: string;
  x: number;
  y: number;
  z: number;
  color: number;
  scale?: number;
  distance?: number;
  zoom?: { min: number; max: number };
  keys: DemoKey[];
  durationMs: number;
  loop?: boolean;
  throughWalls?: boolean;
}

const markers: DemoMarker[] = [
  ...POINT_COORDS.map((point, index) => ({
    id: point.id,
    title: `Point ${index + 1}`,
    description: index === 0 ? 'First capture point' : undefined,
    x: point.x,
    y: point.y,
    z: point.z,
    color: POINT_COLORS[index] ?? 0xffffffff,
    keys: [],
    durationMs: 0,
  })),
  {
    id: 'fx-pulse',
    title: 'Pulse',
    x: POINT_1.x + 3,
    y: POINT_1.y,
    z: POINT_1.z,
    color: 0xffff0000,
    keys: [
      { at: 0, scale: 1 },
      { at: 0.5, scale: 2, easing: 3 },
      { at: 1, scale: 1, easing: 3 },
    ],
    durationMs: 1200,
  },
  {
    id: 'fx-spin',
    title: 'Spin',
    x: POINT_1.x + 6,
    y: POINT_1.y,
    z: POINT_1.z,
    color: 0xff00ff00,
    keys: [
      { at: 0, rotation: 0 },
      { at: 1, rotation: 6.2831853 },
    ],
    durationMs: 4000,
  },
  {
    id: 'fx-blink',
    title: 'Blink',
    x: POINT_1.x + 9,
    y: POINT_1.y,
    z: POINT_1.z,
    color: 0xff0000ff,
    keys: [
      { at: 0, color: 0xff0000ff },
      { at: 0.5, color: 0xffffff00, easing: 3 },
      { at: 1, color: 0xff0000ff, easing: 3 },
    ],
    durationMs: 2000,
  },
  {
    id: 'fx-near',
    title: 'Near only',
    x: POINT_1.x + 12,
    y: POINT_1.y,
    z: POINT_1.z,
    color: 0xffffffff,
    distance: 30,
    keys: [],
    durationMs: 0,
  },
  {
    id: 'fx-zoomed',
    title: 'Zoom 2..4',
    x: POINT_1.x + 15,
    y: POINT_1.y,
    z: POINT_1.z,
    color: 0xff8000ff,
    zoom: { min: 2, max: 4 },
    keys: [],
    durationMs: 0,
  },
];

function register(bridge: NonNullable<typeof mp.game.MarkersBridge>, marker: DemoMarker): void {
  console.log(`[markers-demo] registering ${marker.id}`);
  bridge.Begin(
    marker.id,
    marker.title,
    marker.description ?? '',
    ICON,
    marker.x,
    marker.y,
    marker.z,
    marker.color,
  );
  bridge.Style(
    marker.id,
    marker.scale ?? 1,
    0,
    marker.distance ?? 100,
    marker.zoom?.min ?? -1,
    marker.zoom?.max ?? -1,
    SURFACE_MASK,
    marker.durationMs,
  );
  bridge.Flags(marker.id, marker.loop ?? true, marker.keys.length, marker.throughWalls ?? true);
  const ok = bridge.Commit(marker.id);
  for (const [keyIndex, key] of marker.keys.entries()) {
    bridge.SetKey(
      marker.id,
      keyIndex,
      key.at,
      key.color ?? marker.color,
      key.scale ?? marker.scale ?? 1,
      key.rotation ?? 0,
      key.easing ?? 0,
    );
  }
  console.log(`[markers-demo] ${marker.id}: ${ok ? 'registered' : 'rejected'}`);
}

/**
 * Registers the markers one by one, 1.5s apart and each logged before it goes
 * in, so a crash names the marker. The teleport runs last: the markers are
 * already in and the console has their status before the client can die.
 */
function spawn(bridge: NonNullable<typeof mp.game.MarkersBridge>): void {
  console.log(`[markers-demo] version ${bridge.GetVersion()}, ${bridge.Probe()}`);
  startAnimation(bridge);
  for (const [index, marker] of markers.entries()) {
    setTimeout(() => {
      try {
        register(bridge, marker);
      } catch (error) {
        console.log(`[markers-demo] ${marker.id} threw:`, String(error));
      }
    }, 1500 * index);
  }

  if (!ENABLE_SPAWN) return;
  const first = POINT_COORDS[0];
  if (!first) return;
  setTimeout(
    () => {
      let moved = false;
      try {
        moved = mp.local.spawnPlayer(POINT_1.x, POINT_1.y, POINT_1.z + 1, 0);
      } catch (error) {
        console.log('[markers-demo] spawnPlayer threw:', String(error));
      }
      console.log('[markers-demo] teleported to point 1:', moved);
    },
    1500 * markers.length + 3000,
  );
}

/**
 * This client build does not expose every hook the declarations promise
 * (`onLocalPlayerSpawned` was missing at runtime) and the REDscript classes
 * attach to `mp.game` only once the world is loaded, so the demo polls for the
 * player and the bridge instead of trusting a hook.
 */
function waitForGame(then: (bridge: NonNullable<typeof mp.game.MarkersBridge>) => void): void {
  const hooks = Object.keys(mp.game).filter((name) => name.startsWith('on'));
  console.log('[markers-demo] game hooks:', hooks.join(',') || '(none)');

  let fired = false;
  let attempts = 0;
  const poll = setInterval(() => {
    attempts += 1;
    let player: unknown;
    let bridge: typeof mp.game.MarkersBridge;
    try {
      // Read `mp.game` fresh every tick: the runtime can replace the object
      // after load, and a captured reference then stays empty.
      player = mp.game.GetPlayer?.();
      bridge = mp.game.MarkersBridge;
    } catch (error) {
      console.log('[markers-demo] probe threw:', String(error));
      clearInterval(poll);
      return;
    }
    if (!player || !bridge) {
      if (attempts === 60) console.log('[markers-demo] still waiting for player/bridge');
      return;
    }
    clearInterval(poll);
    if (fired) return;
    fired = true;
    try {
      then(bridge);
    } catch (error) {
      console.log('[markers-demo] spawn failed:', String(error));
    }
  }, 500);
}

try {
  waitForGame((bridge) => {
    spawn(bridge);
  });
} catch (error) {
  console.log('[markers-demo] client failed:', String(error));
}
