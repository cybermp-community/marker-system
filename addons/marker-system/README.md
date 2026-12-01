# markers

CyberMP addon: declarative markers for the world map, the minimap and the 3D
world. You describe a marker once; REDscript keeps it alive, applies its icon,
colour, size and rotation every frame and runs its timeline. The client never
ticks.

## What it does

- One marker = one declaration: position, icon, colour, scale, rotation,
  display distance, world-map zoom range, target surfaces.
- Timeline animation with non-linear easing (`linear`, `easeIn`, `easeOut`,
  `easeInOut`, `sine`, `step`); keyframes interpolate colour, scale and rotation.
- A non-empty description shows in the world-map tooltip on hover.
- State lives in REDscript, so a marker stays put while the addon that created
  it is reloaded; stopping the `markers` resource itself clears everything.

## Public API

The contract is a REDscript class compiled into `final_redscripts`, so any
resource with `use_game_natives = true` calls it without importing anything:

```ts
const bridge = mp.game.MarkersBridge;

// Every call carries at most eight arguments: the JS bridge crashes the client
// on longer argument lists, so a marker is staged in four short calls.
bridge?.Begin(
  'cap-1',
  'Capture point',
  'Hold the zone',
  'MappinIcons.GenericDeviceMappin',
  x,
  y,
  z,
  0xffff0000,
);

bridge?.Style(
  'cap-1',
  1.5, // scale
  0, // rotation, radians
  100, // distance, metres (3D only)
  -1, // zoomMin, -1 = unbounded
  -1, // zoomMax
  7, // surfaces (recorded; one definition serves all three today)
  0,
); // durationMs, informational for the caller's own timer

bridge?.Flags(
  'cap-1',
  true, // loop
  true,
); // throughWalls

bridge?.Commit('cap-1'); // registers the mappin

// Animation is the caller's clock: compute the value and paint it.
bridge?.Paint('cap-1', 0xff00ff00, 2, 0);
```

Type declarations ship in `types/index.d.ts`, so a consumer can add the class
to its own `mp` global:

```ts
import type { MarkersBridge } from 'markers';
declare global {
  const mp: MpClient & { game: MpClient['game'] & { MarkersBridge?: MarkersBridge } };
}
```

`Begin`/`Style`/`Flags` write the declaration, `Commit` registers or moves the
mappin, `SetKey` fills the timeline and REDscript plays it. `Paint` recolours,
rescales or rotates a live marker outside the timeline; `SetVisible` is separate.

## Limits

- `icon` is a _texture part name_ of the vanilla `mappin_icons.inkatlas`
  (`apartment`, `dynamic_event`, `wait`, `outpost`, `Hit`, `Allow`, `BackOut`, ...).
  The same part is drawn on the world map, the minimap and in 3D — 3D only agrees
  because the vanilla `UpdateIcon` body is skipped for our mappins. There is no
  custom atlas and no `.archive`; `shared/src/icons.ts` exports `MAPPIN_PARTS`.
- `Texture(id, 'MappinIcons.<Name>')` sets the TweakDB icon instead. The engine
  then draws that record on its own, so use it only when a TweakDB record is a
  better fit; it replaces the part, it does not combine with it.
- The world-map zoom range only affects the world map, not the minimap or 3D.
- `surfaces` is recorded but not yet enforced: one mappin definition serves all
  three surfaces, because a filter group resolves one definition per variant.
- `throughWalls` defaults to false; a marker inside a building is invisible in 3D
  until it is set.
- Animation runs in REDscript at frame rate; a marker's timeline restarts when
  its declaration is resent.
  Until the map reports a zoom level, level 0 is assumed.
- `mp.exports` is not used; the REDscript class is the contract.
- Validation lives in the client facade: an empty icon, a non-positive scale or
  a malformed colour is replaced and reported. A caller that talks to
  `mp.game.MarkersBridge` directly gets none of that.
- A timeline with a single keyframe is inert: the marker keeps its base values.
- Removing this addon removes the markers: nothing else owns the patch surface.

## Development

```bash
pnpm --filter gangwar-markers test     # node --test on the TypeScript half
pnpm exec cybermp build                # bundles the client, compiles the .reds
pnpm exec cybermp check
pnpm exec cybermp pack markers --tarball
```

The REDscript half has no unit tests: `cybermp build` is its compile gate and
the in-game checklist in `docs/superpowers/plans/2026-11-30-markers-addon.md`
covers behaviour.

## License

MIT.
