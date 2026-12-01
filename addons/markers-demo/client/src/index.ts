/**
 * Zoom probe for the markers addon: two markers 50 m apart that differ only in
 * the zoom range, so any difference on the world map comes from the range.
 * Every call goes through `mp.game.MarkersBridge` — the addon is REDscript only.
 *
 * `Probe()` reports the zoom level the addon currently sees; the demo logs it
 * whenever it changes, so the map's level numbers can be read off the log.
 */
const ANCHOR = { x: -2081.944, y: -979.533, z: 8.4 };
const GRID_STEP = 1000;
const SURFACE_MASK = 7;
const ENABLE_SPAWN = true;

interface DemoKey {
  at: number;
  color: string;
  scale: number;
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
  color: string;
  distance?: number;
  zoom?: { min: number; max: number };
  keys: DemoKey[];
  durationMs: number;
  loop?: boolean;
  throughWalls?: boolean;
}

const markers: DemoMarker[] = [
  {
    id: 'zoom-test',
    title: 'Closest zoom only',
    description: 'visible only at the closest zoom (zoom < 3000)',
    icon: 'asterix',
    x: ANCHOR.x,
    y: ANCHOR.y,
    z: ANCHOR.z,
    color: '#00ffff',
    distance: 0,
    zoom: { min: 2000, max: 3000 },
    keys: [],
    durationMs: 0,
    throughWalls: true,
  },
  {
    id: 'zoom-control',
    title: 'No zoom limit',
    description: 'control: always on the map',
    icon: 'apartment',
    x: ANCHOR.x + GRID_STEP,
    y: ANCHOR.y,
    z: ANCHOR.z,
    color: '#ffffff',
    distance: 0,
    keys: [],
    durationMs: 0,
    throughWalls: true,
  },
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
    1,
    0,
    marker.distance ?? 0,
    marker.zoom?.min ?? -1,
    marker.zoom?.max ?? -1,
    SURFACE_MASK,
    marker.durationMs,
  );
  bridge.Flags(marker.id, marker.loop ?? true, marker.throughWalls ?? true);
  for (const key of marker.keys) {
    bridge.Key(marker.id, key.at, key.color, key.scale, key.rotation ?? 0, key.easing ?? 0);
  }
  const ok = bridge.Commit(marker.id);
  console.log(`[markers-demo] ${marker.id}: ${ok ? 'registered' : 'rejected'}`);
}

/** Logs the state the addon reports, every time it changes. */
function watchState(bridge: NonNullable<typeof mp.game.MarkersBridge>): void {
  let last = '';
  setInterval(() => {
    const state = bridge.Probe();
    if (state === last) return;
    last = state;
    console.log('[markers-demo] state:', state);
  }, 1000);
}

function spawn(bridge: NonNullable<typeof mp.game.MarkersBridge>): void {
  console.log(`[markers-demo] version ${bridge.GetVersion()}, ${bridge.Probe()}`);
  for (const marker of markers) {
    try {
      register(bridge, marker);
    } catch (error) {
      console.log(`[markers-demo] ${marker.id} threw:`, String(error));
    }
  }
  watchState(bridge);

  if (!ENABLE_SPAWN) return;
  setTimeout(() => {
    let moved = false;
    try {
      moved = mp.local.spawnPlayer(ANCHOR.x, ANCHOR.y, ANCHOR.z + 1, 0);
    } catch (error) {
      console.log('[markers-demo] spawnPlayer threw:', String(error));
    }
    console.log('[markers-demo] teleported to the anchor:', moved);
  }, 3000);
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
