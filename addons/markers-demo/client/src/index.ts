import type { Easing, MappinPart, MarkerSystem } from '../../../marker-system/shared/src/index';

/**
 * Demo for the marker-system addon. Every call goes through `mp.game.MarkerSystem`:
 * the addon itself is REDscript only, and its animation runs in the game.
 *
 * It registers one marker per atlas texture part on a 6-wide grid 50 m apart,
 * an animation row, five spots off the grid, and two probes that show the
 * range limits — plus a row for surface selection.
 */
const ANCHOR = { x: -2081.944, y: -979.533, z: 8.4 };
const GRID_STEP = 50;
const GRID_COLUMNS = 6;

/** `Style` surface flags. The package ships declarations only, so copy these values. */
const SURFACE = { World: 1, Map: 2, Minimap: 4, All: 7 } as const;

const ENABLE_SPAWN = true;

/** Texture parts of the vanilla `mappin_icons.inkatlas`. */
const PARTS: MappinPart[] = [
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
  'QuestSuccess',
  'QuestSuccessPopup',
  'QuestionMark',
  'FastTravel',
  // Phantom Liberty only: users without the DLC see this one empty.
  'Dogtown',
];

/** Five spots below the grid, to check markers away from the atlas rows. */
const SPOT_COORDS: { id: string; x: number; y: number; z: number }[] = [
  { id: 'spot-1', x: ANCHOR.x - 300, y: ANCHOR.y - 300, z: ANCHOR.z },
  { id: 'spot-2', x: ANCHOR.x - 150, y: ANCHOR.y - 320, z: ANCHOR.z },
  { id: 'spot-3', x: ANCHOR.x + 150, y: ANCHOR.y - 300, z: ANCHOR.z },
  { id: 'spot-4', x: ANCHOR.x + 300, y: ANCHOR.y - 340, z: ANCHOR.z },
  { id: 'spot-5', x: ANCHOR.x, y: ANCHOR.y - 400, z: ANCHOR.z },
];

const POINT_COLORS = ['#00ffff', '#ff0000', '#00ff00', '#0000ff', '#ff8000'];

interface DemoKey {
  at: number;
  color: string;
  scale: number;
  rotation?: number;
  easing?: Easing;
}

interface DemoMarker {
  id: string;
  title: string;
  description?: string;
  icon: MappinPart;
  x: number;
  y: number;
  z: number;
  color: string;
  distance?: number;
  mapDistance?: number;
  zoom?: { min: number; max: number };
  surfaceMask?: number;
  useDefaultStyle?: boolean;
  keys: DemoKey[];
  durationMs: number;
  loop?: boolean;
  throughWalls?: boolean;
}

/** One marker per atlas part: every icon the game draws on all three surfaces. */
const partMarkers: DemoMarker[] = PARTS.map((part, index) => ({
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

/** Animation checks: REDscript samples these keyframes on its own tick. */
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

/** One marker per range limit, so the difference is the limit and nothing else. */
const probeMarkers: DemoMarker[] = [
  {
    id: 'probe-distance',
    title: '3D within 30 m',
    description: 'distance 30: hidden in 3D past 30 m, still drawn on the map',
    icon: 'danger',
    x: ANCHOR.x - GRID_STEP,
    y: ANCHOR.y + GRID_STEP,
    z: ANCHOR.z,
    color: '#ff00ff',
    distance: 30,
    keys: [],
    durationMs: 0,
    throughWalls: true,
  },
  {
    id: 'probe-map',
    title: 'Map within 30 m',
    description: 'mapDistance 30: hidden on map and minimap past 30 m, still drawn in 3D',
    icon: 'danger',
    x: ANCHOR.x - GRID_STEP * 2,
    y: ANCHOR.y + GRID_STEP * 2,
    z: ANCHOR.z,
    color: '#00ff00',
    mapDistance: 30,
    keys: [],
    durationMs: 0,
    throughWalls: true,
  },
  {
    id: 'probe-bare',
    title: '',
    description: '',
    icon: 'apartment',
    x: ANCHOR.x - GRID_STEP * 3,
    y: ANCHOR.y + GRID_STEP,
    z: ANCHOR.z,
    color: '#ffffff',
    distance: 0,
    keys: [],
    durationMs: 0,
    throughWalls: true,
  },
  {
    id: 'probe-zoom',
    title: 'Closest zoom',
    description: 'zoom 2000..3000: world map, closest view only',
    icon: 'asterix',
    x: ANCHOR.x - GRID_STEP * 2,
    y: ANCHOR.y + GRID_STEP,
    z: ANCHOR.z,
    color: '#00ffff',
    distance: 0,
    zoom: { min: 2000, max: 3000 },
    keys: [],
    durationMs: 0,
    throughWalls: true,
  },
];

/** Same atlas part, different colours and positions; the control skips Style. */
const surfaceMarkers: DemoMarker[] = (
  [
    ['World only', '#ff4040', SURFACE.World],
    ['Map only', '#40ff40', SURFACE.Map],
    ['Minimap only', '#4080ff', SURFACE.Minimap],
    ['World + minimap', '#ffff40', SURFACE.World | SURFACE.Minimap],
    ['All (default)', '#ffffff', SURFACE.All],
  ] as const
).map(([title, color, surfaceMask], index) => ({
  id: `surface-${index}`,
  title,
  icon: 'apartment',
  x: ANCHOR.x + (index - 2) * 24,
  y: ANCHOR.y + 24,
  z: ANCHOR.z,
  color,
  surfaceMask,
  useDefaultStyle: index === 4,
  keys: [],
  durationMs: 0,
}));

const markers: DemoMarker[] = [
  ...partMarkers,
  ...animationMarkers,
  ...probeMarkers,
  ...surfaceMarkers,
  ...SPOT_COORDS.map<DemoMarker>((spot, index) => ({
    id: spot.id,
    title: `Spot ${index + 1}`,
    description: index === 0 ? 'A description shows in the tooltip' : undefined,
    icon: 'outpost',
    x: spot.x,
    y: spot.y,
    z: spot.z,
    color: POINT_COLORS[index % POINT_COLORS.length] ?? '#ffffff',
    distance: 0,
    keys: [],
    durationMs: 0,
    throughWalls: true,
  })),
];

function register(bridge: MarkerSystem, marker: DemoMarker): void {
  const { id, title, description, icon, x, y, z, color } = marker;
  const rejected = (stage: string) => console.warn(`[markers-demo] ${id}: ${stage} rejected`);
  console.log(`[markers-demo] ${id}: registering at ${x.toFixed(1)},${y.toFixed(1)}`);
  if (!bridge.Begin(id, title, description ?? '', icon, x, y, z, color)) {
    rejected('Begin');
    return;
  }
  if (
    !marker.useDefaultStyle &&
    !bridge.Style(
      id,
      1,
      0,
      marker.distance ?? 0,
      marker.zoom?.min ?? -1,
      marker.zoom?.max ?? -1,
      marker.surfaceMask ?? SURFACE.All,
      marker.durationMs,
    )
  ) {
    rejected('Style');
    return;
  }
  if (
    (marker.distance !== undefined || marker.mapDistance !== undefined) &&
    !bridge.Distance(id, marker.distance ?? 0, marker.mapDistance ?? 0)
  ) {
    rejected('Distance');
    return;
  }
  if (!bridge.Flags(id, marker.loop ?? true, marker.throughWalls ?? true)) {
    rejected('Flags');
    return;
  }
  for (const key of marker.keys) {
    if (!bridge.Key(id, key.at, key.color, key.scale, key.rotation ?? 0, key.easing ?? 0)) {
      rejected(`Key at ${key.at}`);
      return;
    }
  }
  if (!bridge.Commit(id)) {
    rejected('Commit');
    return;
  }
  console.log(`[markers-demo] ${id}: registered`);
}

/**
 * Registers the markers 400 ms apart, each logged before it goes in, so a crash
 * names the marker instead of the whole batch. The teleport runs last.
 */
function spawn(bridge: MarkerSystem): void {
  const version = bridge.GetVersion();
  console.log(`[markers-demo] version ${version}, ${bridge.Probe()}`);
  if (version !== 8) {
    console.warn('[markers-demo] expected MarkerSystem v8; skipping demo');
    return;
  }
  for (const [index, marker] of markers.entries()) {
    setTimeout(() => {
      try {
        register(bridge, marker);
      } catch (error) {
        console.log(`[markers-demo] ${marker.id} threw:`, String(error));
      }
    }, 400 * index);
  }
  setTimeout(
    () => {
      try {
        console.log('[markers-demo] state:', bridge.Probe());
      } catch (error) {
        console.warn('[markers-demo] final probe failed:', String(error));
      }
    },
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
function waitForGame(then: (bridge: MarkerSystem) => void): void {
  const hooks = Object.keys(mp.game).filter((name) => name.startsWith('on'));
  console.log('[markers-demo] game hooks:', hooks.join(',') || '(none)');

  let fired = false;
  let attempts = 0;
  const poll = setInterval(() => {
    attempts += 1;
    let player: unknown;
    let bridge: typeof mp.game.MarkerSystem;
    try {
      // Read `mp.game` fresh every tick: the runtime can replace the object
      // after load, and a stored reference then stays empty.
      player = mp.game.GetPlayer?.();
      bridge = mp.game.MarkerSystem;
    } catch (error) {
      console.log('[markers-demo] probe threw:', String(error));
      clearInterval(poll);
      return;
    }
    if (!player || !bridge) {
      if (attempts === 60) {
        console.warn(`[markers-demo] still waiting for ${!player ? 'player' : 'MarkerSystem'}`);
      }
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
