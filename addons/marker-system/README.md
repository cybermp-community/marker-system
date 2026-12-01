# markers

CyberMP addon: declarative markers for the world map, the minimap and the 3D
world. REDscript only — you declare a marker and the game keeps it alive, applies
its icon, colour, size and rotation every frame and runs its timeline. There is no
client script in the addon and nothing to tick on the JS side.

## What it does

- One marker = one declaration: position, icon, colour, scale, rotation, display
  distance, world-map zoom range, target surfaces.
- Timeline animation with non-linear easing (`linear`, `easeIn`, `easeOut`,
  `easeInOut`, `sine`, `step`); keyframes interpolate colour, scale and rotation,
  sampled per frame in REDscript.
- A non-empty description shows in the world-map tooltip on hover.
- State lives in REDscript, so a marker stays put while the addon that created it
  is reloaded; stopping the `markers` resource itself clears everything.

## Public API

The contract is a REDscript class compiled into `final_redscripts`, so any resource
with `use_game_natives = true` calls it without importing anything. Types are
published in `types/index.d.ts`; every call carries at most eight arguments, because
the JS bridge crashes the client on longer argument lists.

```ts
const bridge = mp.game.MarkersBridge;

bridge?.Begin(
  'cap-1',
  'Capture point',
  'Hold the zone',
  'outpost', // texture part of mappin_icons.inkatlas
  x,
  y,
  z,
  '#ff3300', // #rgb, #rrggbb or #rrggbbaa
);

bridge?.Style(
  'cap-1',
  1.5, // scale
  0, // rotation, radians
  100, // distance, metres (3D only; 0 = unlimited)
  -1, // zoomMin, -1 = unbounded; map zoom units, smaller = closer
  -1, // zoomMax
  7, // surfaces: world 1, map 2, minimap 4
  2000, // timeline length, ms
);

bridge?.Flags('cap-1', true, true); // loop, draw through walls

// Keyframes: at (0..1), colour, scale, rotation, easing.
bridge?.Key('cap-1', 0, '#ff3300', 1, 0, 4);
bridge?.Key('cap-1', 1, '#ff3300', 1.6, 0, 4);

bridge?.Commit('cap-1'); // registers the mappin and starts the timeline
```

Type declarations ship in `types/index.d.ts`, so a consumer can add the class to its
own `mp` global:

```ts
import type { MarkersBridge } from 'markers';
declare global {
  const mp: MpClient & { game: MpClient['game'] & { MarkersBridge?: MarkersBridge } };
}
```

`Begin`/`Style`/`Flags`/`Key` write the declaration, `Commit` registers or moves the
mappin and starts the timeline, and REDscript plays it. `Paint(id, color, scale,
rotation)` overrides the animated values once, outside the timeline; `SetVisible`
hides without unregistering; `Remove` and `Clear` clean up.

Sending `Begin` again resets the marker: keyframes are cleared and the timeline
restarts, so a resend is idempotent.

## Icons

`icon` is a _texture part name_ of the vanilla `mappin_icons.inkatlas`
(`apartment`, `dynamic_event`, `wait`, `outpost`, `Hit`, `Allow`, `BackOut`, ...).
The same part is drawn on the world map, the minimap and in 3D — 3D only agrees
because the vanilla `UpdateIcon` body is skipped for our mappins. There is no custom
atlas and no `.archive`. `types/index.d.ts` lists `MappinPart` and `MappinIcon`;
anything else is accepted too, and an empty part falls back to `apartment`. A part the client cannot resolve draws nothing at all — `MapPin` behaved that way on the live atlas, which is why it is not in the catalogue.

`Texture(id, 'MappinIcons.<Name>')` sets the TweakDB icon instead. The engine then
draws that record on its own, so use it only when a TweakDB record is a better fit;
it replaces the part, it does not combine with it.

## Limits

- `distance` caps the marker's 3D visibility: past that many metres the addon hides
  the icon itself, so it works on any mappin type. `0` means unlimited; the default
  is 100. The world map and the minimap always draw it.
- Zoom is resolved by the engine per mappin _type_, so the addon ships two bands
  instead of arbitrary ranges: a marker with `zoomMin`/`zoomMax` at `-1` joins the
  band that is listed in every world-map zoom tier, and a marker with any
  non-negative bound joins the band registered only in the closer tiers
  (`ZoomLevelExtraMappins`, `ZoomLevelSubDistricts`). Zoom never affects the
  minimap or 3D. A hook that re-applied the range every map frame crashed the
  client, so the ranges are data, not code.
- `surfaces` is recorded but not yet enforced: one mappin definition serves all
  three surfaces, because a filter group resolves one definition per variant.
- `throughWalls` defaults to false; a marker inside a building is invisible in 3D
  until it is set.
- Animation runs in REDscript at frame rate; a marker's timeline restarts when its
  declaration is resent. Until the map reports a zoom level, level 0 is assumed.
- `mp.exports` is not used; the REDscript class is the contract.
- Validation lives in REDscript: an unknown colour is white, a non-positive scale
  is 1, a negative duration is 0, an empty icon is `apartment`.
- A timeline with a single keyframe is inert: the marker keeps its base values.
- Removing this addon removes the markers: nothing else owns the patch surface.

## Development

```bash
pnpm --filter gangwar-markers test     # contract parity between MarkersBridge.reds and the types
pnpm exec cybermp build --no-browser  # compiles the .reds; the addon has no client bundle
pnpm exec cybermp check
pnpm exec cybermp pack markers --tarball
```

The REDscript half has no unit tests: `cybermp build` is its compile gate and the
in-game ladder covers behaviour.

## License

MIT.
