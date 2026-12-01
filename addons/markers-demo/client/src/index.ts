/**
 * Test driver for the markers addon. It does not import `markers`: every call
 * goes through `mp.game.MarkersBridge`, which is the public contract.
 *
 * Two groups: every texture part the old capture points used, spread 25 m
 * apart so they do not clump on the world map, and the five Heywood capture
 * points themselves.
 */
const ANCHOR = { x: -2081.944, y: -979.533, z: 8.4 };

/** Texture parts the old capture points used, from mappin_icons.inkatlas. */
const CAPTURE_ICONS = ['apartment', 'dynamic_event', 'wait', 'outpost', 'Hit', 'Allow', 'BackOut'];

const POINT_COORDS: { id: string; x: number; y: number; z: number }[] = [
  { id: 'pt-glen-1', x: -1907.05, y: -986.437, z: 8.6 },
  { id: 'pt-glen-2', x: -1793.944, y: -1283.508, z: 22.9 },
  { id: 'pt-glen-3', x: -1503.666, y: -1090.189, z: 9.4 },
  { id: 'pt-glen-4', x: -1720.856, y: -364.657, z: -10.9 },
  { id: 'pt-vista', x: -894.576, y: -338.96, z: 16.0 },
];

const POINT_COLORS = [0xff00ffff, 0xffff0000, 0xff00ff00, 0xff0000ff, 0xffff8000];

// Teleport to the anchor after the markers are in, so the 3D and minimap
// surfaces can be checked where the map is inspected.
const ENABLE_SPAWN = true;

const ICON = 'apartment';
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
  icon: string;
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
  texture?: number;
}

/** One marker per capture-point texture part, 25 m apart along the street. */
const iconMarkers: DemoMarker[] = CAPTURE_ICONS.map((icon, index) => ({
  id: `icon-${icon}`,
  title: icon,
  description: `texture part: ${icon}`,
  icon,
  x: ANCHOR.x + 25 * index,
  y: ANCHOR.y,
  z: ANCHOR.z,
  color: POINT_COLORS[index % POINT_COLORS.length] ?? 0xffffffff,
  keys: [],
  durationMs: 0,
  throughWalls: true,
  texture: index,
}));

/** Animation checks, a second row 25 m behind the icons. */
const animationMarkers: DemoMarker[] = [
  {
    id: 'fx-pulse',
    title: 'Pulse',
    icon: 'outpost',
    x: ANCHOR.x,
    y: ANCHOR.y + 25,
    z: ANCHOR.z,
    color: 0xffff0000,
    durationMs: 1200,
    keys: [],
    throughWalls: true,
  },
  {
    id: 'fx-blink',
    title: 'Blink',
    description: 'blue <-> yellow every 500 ms',
    icon: 'dynamic_event',
    x: ANCHOR.x + 25,
    y: ANCHOR.y + 25,
    z: ANCHOR.z,
    color: 0xff0000ff,
    durationMs: 2000,
    keys: [],
    throughWalls: true,
  },
  {
    id: 'fx-near',
    title: 'Near only',
    icon: 'wait',
    x: ANCHOR.x + 50,
    y: ANCHOR.y + 25,
    z: ANCHOR.z,
    color: 0xffffffff,
    distance: 30,
    keys: [],
    durationMs: 0,
    throughWalls: true,
  },
  {
    id: 'fx-zoomed',
    title: 'Zoom 2..4',
    icon: 'Hit',
    x: ANCHOR.x + 75,
    y: ANCHOR.y + 25,
    z: ANCHOR.z,
    color: 0xff8000ff,
    zoom: { min: 2, max: 4 },
    keys: [],
    durationMs: 0,
    throughWalls: true,
  },
];

const markers: DemoMarker[] = [
  ...iconMarkers,
  ...animationMarkers,
  ...POINT_COORDS.map((point, index) => ({
    id: point.id,
    title: `Point ${index + 1}`,
    description: index === 0 ? 'First capture point' : undefined,
    icon: CAPTURE_ICONS[index % CAPTURE_ICONS.length] ?? ICON,
    x: point.x,
    y: point.y,
    z: point.z,
    color: POINT_COLORS[index] ?? 0xffffffff,
    keys: [],
    durationMs: 0,
    throughWalls: true,
  })),
];

function register(bridge: NonNullable<typeof mp.game.MarkersBridge>, marker: DemoMarker): void {
  console.log(`[markers-demo] registering ${marker.id}`);
  bridge.Begin(
    marker.id,
    marker.title,
    marker.description ?? '',
    marker.icon,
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
  bridge.Flags(marker.id, marker.loop ?? true, marker.throughWalls ?? true);
  bridge.Texture(marker.id, marker.texture ?? 0);
  const ok = bridge.Commit(marker.id);
  console.log(`[markers-demo] ${marker.id}: ${ok ? 'registered' : 'rejected'}`);
}

/**
 * The demo drives animation the way the old project did: a timer picks the
 * value and `Paint` writes it; REDscript refreshes every bound controller.
 */
function startAnimation(bridge: NonNullable<typeof mp.game.MarkersBridge>): void {
  const start = Date.now();
  setInterval(() => {
    const now = Date.now() - start;
    const pulse = 1 + 0.5 * (1 - Math.cos((2 * Math.PI * now) / 1200));
    bridge.Paint('fx-pulse', 0xffff0000, pulse, 0);
    bridge.Paint('fx-blink', Math.floor(now / 500) % 2 === 0 ? 0xff0000ff : 0xffffff00, 1, 0);
  }, 100);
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
  setTimeout(
    () => {
      let moved = false;
      try {
        moved = mp.local.spawnPlayer(ANCHOR.x, ANCHOR.y, ANCHOR.z + 1, 0);
      } catch (error) {
        console.log('[markers-demo] spawnPlayer threw:', String(error));
      }
      console.log('[markers-demo] teleported to the anchor:', moved);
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
