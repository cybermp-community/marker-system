/**
 * Test driver for the markers addon. Every call goes through
 * `mp.game.MarkersBridge`, which is the public contract — the addon is
 * REDscript only, and its animation runs in the game, not here.
 *
 * It registers one marker per atlas texture part on a 6-wide grid 25 m apart,
 * plus an animation row and the five Heywood capture points.
 */
const ANCHOR = { x: -2081.944, y: -979.533, z: 8.4 };
const GRID_STEP = 50;
const GRID_COLUMNS = 6;
const SURFACE_MASK = 7;
const ENABLE_SPAWN = true;

/** Texture parts of the vanilla `mappin_icons.inkatlas`. */
const PARTS = [
  'apartment',
  'dynamic_event',
  'wait',
  'outpost',
  'Hit',
  'Allow',
  'BackOut',
  'asterix',
  'map_bounty',
  'Distract',
  'TakeControl',
  'Techie',
  'Solo',
  'Netrunner',
  'GetIn',
  'devil_horns',
  'Cool',
  'Reflex',
  'LifepathCorpo',
  'LifepathNomad',
  'LifepathStreetKid',
  'danger',
  'codex_character',
  'MapPin',
  'QuestSuccess',
  'QuestSuccessPopup',
  'QuestionMark',
  'FastTravel',
  // Phantom Liberty only: users without the DLC see this one empty.
  'Dogtown',
];

const POINT_COORDS: { id: string; x: number; y: number; z: number }[] = [
  { id: 'pt-glen-1', x: -1907.05, y: -986.437, z: 8.6 },
  { id: 'pt-glen-2', x: -1793.944, y: -1283.508, z: 22.9 },
  { id: 'pt-glen-3', x: -1503.666, y: -1090.189, z: 9.4 },
  { id: 'pt-glen-4', x: -1720.856, y: -364.657, z: -10.9 },
  { id: 'pt-vista', x: -894.576, y: -338.96, z: 16.0 },
];

const POINT_COLORS = ['#00ffff', '#ff0000', '#00ff00', '#0000ff', '#ff8000'];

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
  scale?: number;
  distance?: number;
  zoom?: { min: number; max: number };
  keys: DemoKey[];
  durationMs: number;
  loop?: boolean;
  throughWalls?: boolean;
}

/** One marker per atlas part: every icon the game draws on all three surfaces. */
const iconMarkers: DemoMarker[] = PARTS.map((part, index) => ({
  id: `part-${part}`,
  title: part,
  description: `mappin_icons part: ${part}`,
  icon: part,
  x: ANCHOR.x + GRID_STEP * (index % GRID_COLUMNS),
  y: ANCHOR.y - GRID_STEP * Math.floor(index / GRID_COLUMNS),
  z: ANCHOR.z,
  color: POINT_COLORS[index % POINT_COLORS.length] ?? '#ffffff',
  distance: 0,
  keys: [],
  durationMs: 0,
  throughWalls: true,
}));

/** Animation checks: REDscript samples these keyframes every frame. */
const animationMarkers: DemoMarker[] = [
  {
    id: 'fx-pulse',
    title: 'Pulse',
    description: 'scale 1 -> 1.6 -> 1, sine easing',
    icon: 'outpost',
    x: ANCHOR.x,
    y: ANCHOR.y + GRID_STEP,
    z: ANCHOR.z,
    color: '#ff0000',
    durationMs: 1200,
    distance: 0,
    keys: [
      { at: 0, color: '#ff0000', scale: 1, easing: 4 },
      { at: 0.5, color: '#ff0000', scale: 1.6, easing: 4 },
      { at: 1, color: '#ff0000', scale: 1, easing: 4 },
    ],
    throughWalls: true,
  },
  {
    id: 'fx-blink',
    title: 'Blink',
    description: 'blue <-> yellow every 1 s',
    icon: 'dynamic_event',
    x: ANCHOR.x + GRID_STEP,
    y: ANCHOR.y + GRID_STEP,
    z: ANCHOR.z,
    color: '#0000ff',
    durationMs: 2000,
    distance: 0,
    keys: [
      { at: 0, color: '#0000ff', scale: 1, easing: 0 },
      { at: 0.5, color: '#ffff00', scale: 1, easing: 0 },
      { at: 1, color: '#0000ff', scale: 1, easing: 0 },
    ],
    throughWalls: true,
  },
  {
    id: 'fx-fade',
    title: 'Fade',
    description: 'dark <-> bright, in-out easing',
    icon: 'wait',
    x: ANCHOR.x + GRID_STEP * 2,
    y: ANCHOR.y + GRID_STEP,
    z: ANCHOR.z,
    color: '#ffffff',
    durationMs: 3000,
    distance: 0,
    keys: [
      { at: 0, color: '#332200', scale: 0.8, easing: 3 },
      { at: 0.5, color: '#ffffff', scale: 1.4, easing: 3 },
      { at: 1, color: '#332200', scale: 0.8, easing: 3 },
    ],
    throughWalls: true,
  },
];

/**
 * Kept away from the grid so they do not clutter it: a control marker with no
 * limits next to the two range limits the addon supports.
 */
const VISTA = { x: -894.576, y: -338.96, z: 16.0 };

const rangeMarkers: DemoMarker[] = [
  {
    id: 'range-control',
    title: 'No limit',
    description: 'control: always visible',
    icon: 'apartment',
    distance: 0,
    x: VISTA.x,
    y: VISTA.y,
    z: VISTA.z,
    color: '#ffffff',
    keys: [],
    durationMs: 0,
    throughWalls: true,
  },
  {
    id: 'range-near',
    title: 'Within 30 m',
    description: 'distance 30',
    icon: 'danger',
    x: VISTA.x + GRID_STEP,
    y: VISTA.y,
    z: VISTA.z,
    color: '#ff0000',
    distance: 30,
    keys: [],
    durationMs: 0,
    throughWalls: true,
  },
  {
    id: 'range-zoom',
    title: 'Zoom 2..4',
    description: 'world map only',
    icon: 'asterix',
    distance: 0,
    x: VISTA.x + GRID_STEP * 2,
    y: VISTA.y,
    z: VISTA.z,
    color: '#00ffff',
    zoom: { min: 2, max: 4 },
    keys: [],
    durationMs: 0,
    throughWalls: true,
  },
];

const markers: DemoMarker[] = [
  ...iconMarkers,
  ...rangeMarkers,
  ...animationMarkers,
  ...POINT_COORDS.map((point, index) => ({
    id: point.id,
    title: `Point ${index + 1}`,
    description: index === 0 ? 'First capture point' : undefined,
    icon: 'outpost',
    x: point.x,
    y: point.y,
    z: point.z,
    color: POINT_COLORS[index % POINT_COLORS.length] ?? '#ffffff',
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
  for (const key of marker.keys) {
    bridge.Key(marker.id, key.at, key.color, key.scale, key.rotation ?? 0, key.easing ?? 0);
  }
  const ok = bridge.Commit(marker.id);
  console.log(`[markers-demo] ${marker.id}: ${ok ? 'registered' : 'rejected'}`);
}

/**
 * Registers the markers one by one, 400 ms apart and each logged before it goes
 * in, so a crash names the marker. The teleport runs last: the markers are
 * already in and the console has their status before the client can die.
 */
function spawn(bridge: NonNullable<typeof mp.game.MarkersBridge>): void {
  console.log(`[markers-demo] version ${bridge.GetVersion()}, ${bridge.Probe()}`);
  for (const [index, marker] of markers.entries()) {
    if (marker.id.startsWith('part-')) {
      const row = Math.floor(index / GRID_COLUMNS) + 1;
      const column = (index % GRID_COLUMNS) + 1;
      console.log(`[markers-demo] grid ${row},${column} = ${marker.title}`);
    }
    setTimeout(() => {
      try {
        register(bridge, marker);
      } catch (error) {
        console.log(`[markers-demo] ${marker.id} threw:`, String(error));
      }
    }, 400 * index);
  }

  setTimeout(
    () => console.log('[markers-demo] after registering:', bridge.Probe()),
    400 * markers.length + 1000,
  );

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
    400 * markers.length + 3000,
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
