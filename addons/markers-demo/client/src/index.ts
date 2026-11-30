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
  color: number;
  scale?: number;
  distance?: number;
  zoom?: { min: number; max: number };
  keys: DemoKey[];
  durationMs: number;
  loop?: boolean;
}

const markers: DemoMarker[] = [
  { id: 'demo-static', title: 'Static', color: 0xff00ffff, scale: 1.5, keys: [], durationMs: 0 },
  {
    id: 'demo-pulse',
    title: 'Pulse',
    color: 0xffff0000,
    keys: [
      { at: 0, scale: 1 },
      { at: 0.5, scale: 2, easing: 3 },
      { at: 1, scale: 1, easing: 3 },
    ],
    durationMs: 1200,
  },
  {
    id: 'demo-spin',
    title: 'Spin',
    color: 0xff00ff00,
    keys: [
      { at: 0, rotation: 0 },
      { at: 1, rotation: 6.2831853 },
    ],
    durationMs: 4000,
  },
  {
    id: 'demo-blink',
    title: 'Blink',
    color: 0xff0000ff,
    keys: [
      { at: 0, color: 0xff0000ff },
      { at: 0.5, color: 0xffffff00, easing: 3 },
      { at: 1, color: 0xff0000ff, easing: 3 },
    ],
    durationMs: 2000,
  },
  {
    id: 'demo-popup',
    title: 'Popup marker',
    description: 'Hovering me should show this description.',
    color: 0xffffffff,
    keys: [],
    durationMs: 0,
  },
  { id: 'demo-near', title: 'Near only', color: 0xffff8000, distance: 30, keys: [], durationMs: 0 },
  {
    id: 'demo-zoomed',
    title: 'Zoom 2..4',
    color: 0xff8000ff,
    zoom: { min: 2, max: 4 },
    keys: [],
    durationMs: 0,
  },
];

function register(
  bridge: NonNullable<typeof mp.game.MarkersBridge>,
  marker: DemoMarker,
  offset: number,
  base: { x: number; y: number; z: number },
): void {
  console.log(`[markers-demo] registering ${marker.id}`);
  const ok = bridge.Upsert(
    marker.id,
    marker.title,
    marker.description ?? '',
    ICON,
    base.x + 1.5 * offset,
    base.y,
    base.z,
    marker.color,
    marker.scale ?? 1,
    0,
    marker.distance ?? 100,
    marker.zoom?.min ?? -1,
    marker.zoom?.max ?? -1,
    SURFACE_MASK,
    marker.keys.length,
    marker.durationMs,
    marker.loop ?? true,
  );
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
 * One marker every 1.5s, each logged before it goes in: when the client dies
 * on registration, the last line in the console names the marker.
 */
function spawn(
  bridge: NonNullable<typeof mp.game.MarkersBridge>,
  base: { x: number; y: number; z: number },
): void {
  // Ladder first: each step is a separate tick, so a crash names the step.
  // 0-9 exercise the REDscript side, 10-12 the JS marshalling.
  type BridgeDebug = {
    DebugStep?: (step: number) => string;
    JsProbeBool?: (value: boolean) => boolean;
    JsProbeFloat?: (value: number) => number;
    JsProbeMany?: (...values: number[]) => number;
  };
  const debug = bridge as unknown as BridgeDebug;
  const ladder: (() => string)[] = [
    ...Array.from({ length: 10 }, (_, step) => () => debug.DebugStep?.(step) ?? 'no-debugstep'),
    () => `10-bool:${String(debug.JsProbeBool?.(true))}`,
    () => `11-float:${String(debug.JsProbeFloat?.(1.5))}`,
    () => `12-many:${String(debug.JsProbeMany?.(...(Array.from({ length: 17 }, () => 1) as number[])))}`,
  ];
  for (const [step, run] of ladder.entries()) {
    setTimeout(() => {
      try {
        console.log(`[markers-demo] ladder ${step}:`, run());
      } catch (error) {
        console.log(`[markers-demo] ladder ${step} threw:`, String(error));
      }
    }, 1200 * step);
  }

  for (const [offset, marker] of markers.entries()) {
    setTimeout(() => {
      try {
        register(bridge, marker, offset, base);
      } catch (error) {
        console.log(`[markers-demo] ${marker.id} threw:`, String(error));
      }
    }, 15000 + 1500 * offset);
  }
  console.log(`[markers-demo] version ${bridge.GetVersion()}, ${bridge.Probe()}`);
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
    const player = mp.game.GetPlayer();
    if (!player) {
      console.log('[markers-demo] player vanished before spawning markers');
      return;
    }
    const position = player.GetWorldPosition();
    spawn(bridge, { x: position.x, y: position.y, z: position.z });
  });
} catch (error) {
  console.log('[markers-demo] client failed:', String(error));
}
