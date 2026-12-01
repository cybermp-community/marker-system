/**
 * Test driver for the markers addon. Every call goes through
 * `mp.game.MarkersBridge`, which is the public contract.
 *
 * It registers one marker per TweakDB mappin icon the game ships, on a 6-wide
 * grid 25 m apart, plus the five Heywood capture points.
 */
const ANCHOR = { x: -2081.944, y: -979.533, z: 8.4 };
const GRID_STEP = 25;

const POINT_COORDS: { id: string; x: number; y: number; z: number }[] = [
  { id: 'pt-glen-1', x: -1907.05, y: -986.437, z: 8.6 },
  { id: 'pt-glen-2', x: -1793.944, y: -1283.508, z: 22.9 },
  { id: 'pt-glen-3', x: -1503.666, y: -1090.189, z: 9.4 },
  { id: 'pt-glen-4', x: -1720.856, y: -364.657, z: -10.9 },
  { id: 'pt-vista', x: -894.576, y: -338.96, z: 16.0 },
];

const POINT_COLORS = [0xff00ffff, 0xffff0000, 0xff00ff00, 0xff0000ff, 0xffff8000];
const ENABLE_SPAWN = true;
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
  icon?: string;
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
  textureId?: string;
}

/**
 * Four icons, four markers each: the same icon repeats inside a group, so it
 * can be compared across the world map, the minimap and 3D.
 */
const ICON_GROUPS = [
  'MappinIcons.QuestMappin',
  'MappinIcons.FastTravelMappin',
  'MappinIcons.DropPointMappin',
  'MappinIcons.NPCMappin',
] as const;

const GROUP_COLORS = [0xffff0000, 0xff00ff00, 0xff0000ff, 0xffffff00];

/** Atlas part for the map and the minimap; `textureId` covers 3D. */
const GROUP_ATLAS = ['apartment', 'dynamic_event', 'outpost', 'wait'];
const PER_GROUP = 4;

const iconMarkers: DemoMarker[] = ICON_GROUPS.flatMap((textureId, group) =>
  Array.from({ length: PER_GROUP }, (_, member) => ({
    id: `g${group + 1}-${member + 1}`,
    title: `${String.fromCharCode(65 + group)}${member + 1}`,
    description: `${textureId} / atlas ${GROUP_ATLAS[group]}`,
    icon: GROUP_ATLAS[group] ?? 'apartment',
    x: ANCHOR.x + GRID_STEP * group,
    y: ANCHOR.y - GRID_STEP * member,
    z: ANCHOR.z,
    color: GROUP_COLORS[group] ?? 0xffffffff,
    keys: [],
    durationMs: 0,
    throughWalls: true,
    textureId,
  })),
);

/** Animation checks, one row behind the grid. */
const animationMarkers: DemoMarker[] = [
  {
    id: 'fx-pulse',
    title: 'Pulse',
    textureId: 'MappinIcons.QuestMappin',
    x: ANCHOR.x,
    y: ANCHOR.y + GRID_STEP,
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
    textureId: 'MappinIcons.DropPointMappin',
    x: ANCHOR.x + GRID_STEP,
    y: ANCHOR.y + GRID_STEP,
    z: ANCHOR.z,
    color: 0xff0000ff,
    durationMs: 2000,
    keys: [],
    throughWalls: true,
  },
  {
    id: 'fx-near',
    title: 'Near only',
    textureId: 'MappinIcons.FastTravelMappin',
    x: ANCHOR.x + GRID_STEP * 2,
    y: ANCHOR.y + GRID_STEP,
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
    textureId: 'MappinIcons.NPCMappin',
    x: ANCHOR.x + GRID_STEP * 3,
    y: ANCHOR.y + GRID_STEP,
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
    x: point.x,
    y: point.y,
    z: point.z,
    color: POINT_COLORS[index % POINT_COLORS.length] ?? 0xffffffff,
    keys: [],
    durationMs: 0,
    throughWalls: true,
    textureId: 'MappinIcons.QuestMappin',
  })),
];

function register(bridge: NonNullable<typeof mp.game.MarkersBridge>, marker: DemoMarker): void {
  console.log(`[markers-demo] registering ${marker.id}`);
  bridge.Begin(
    marker.id,
    marker.title,
    marker.description ?? '',
    marker.icon ?? 'apartment',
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
  bridge.Texture(marker.id, marker.textureId ?? 'MappinIcons.GenericDeviceMappin');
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
    }, 400 * index);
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
