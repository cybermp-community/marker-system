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
bridge?.Upsert(
  'cap-1', // id
  'Capture point', // title
  'Hold the zone', // description (empty = no tooltip)
  'MappinIcons.GenericDeviceMappin', // texture part from mappin_icons.inkatlas
  x,
  y,
  z, // world position
  0xffff0000, // colour, (a<<24)|(r<<16)|(g<<8)|b; 0 = unset
  1.5, // scale
  0, // rotation, radians
  100, // distance, metres (3D only)
  -1, // zoomMin, -1 = unbounded
  -1, // zoomMax
  7, // surfaces: world=1, map=2, minimap=4
  2, // keyCount
  2000, // durationMs
  true, // loop
);
bridge?.SetKey('cap-1', 0, 0, 0xffff0000, 1, 0, 0);
bridge?.SetKey('cap-1', 1, 1, 0xff00ff00, 2, 0, 3);
```

Type declarations ship in `types/index.d.ts`, so a consumer can add the class
to its own `mp` global:

```ts
import type { MarkersBridge } from 'markers';
declare global {
  const mp: MpClient & { game: MpClient['game'] & { MarkersBridge?: MarkersBridge } };
}
```

`Upsert` resets the marker's keyframes; send `SetKey` for every index after it.
`SetVisible` is separate from `Upsert`. Changing `surfaceMask` re-registers the
mappin under the same string id.

## Limits

- Icons come from the vanilla `mappin_icons.inkatlas`; there is no custom atlas.
- The world-map zoom range only affects the world map, not the minimap or 3D.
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
