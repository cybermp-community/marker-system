<h1 align="center">markers</h1>

<p align="center">Declarative markers for the world map, the minimap and the 3D world, entirely in REDscript.</p>

<p align="center"><a href="./README.ru.md">Русский</a> | English</p>

You declare a marker and the game keeps it alive: it applies the icon, colour,
scale and rotation, and runs the timeline. There is no client script in the addon
and nothing to tick on the JS side.

## What it does

- One marker = one declaration: position, icon, colour, scale, rotation, 3D
  distance, world-map zoom range, target surfaces.
- Timeline animation with non-linear easing (`linear`, `easeIn`, `easeOut`,
  `easeInOut`, `sine`, `step`); keyframes interpolate colour, scale and rotation,
  sampled by REDscript on its own tick.
- The hover tooltip follows the declaration: no title and no description means no
  tooltip, a title alone shows only the title, both are printed together.
- State lives in REDscript, so a marker stays put while the addon that created it
  is reloaded; stopping the `markers` resource itself clears everything.

## Quick start

1. Put the addon under `addons/markers` (or unpack the release tarball there) and
   rebuild: `pnpm exec cybermp build`.
2. From any resource with `use_game_natives = true`, declare a marker:

```ts
const markers = mp.game.MarkerSystem;
markers?.Begin('cap-1', 'Capture point', 'Hold the zone', 'outpost', x, y, z, '#ff3300');
markers?.Commit('cap-1');
```

That is the whole contract for a static marker: `Begin` alone registers nothing,
`Commit` does.

## Public API

The contract is a REDscript class compiled into `final_redscripts`, so any resource
with `use_game_natives = true` calls it without importing anything. Types are
published in `types/index.d.ts`; every call carries at most eight arguments, because
the JS side crashes the client on longer argument lists.

```ts
const markers = mp.game.MarkerSystem;

markers?.Begin(
  'cap-1',
  'Capture point',
  'Hold the zone',
  'outpost', // texture part of mappin_icons.inkatlas
  x,
  y,
  z,
  '#ff3300', // #rgb, #rrggbb or #rrggbbaa
);

markers?.Style(
  'cap-1',
  1.5, // scale
  0, // rotation, radians
  100, // distance, metres (3D only; 0 = unlimited)
  -1, // zoomMin, -1 = unbounded; map zoom units, smaller = closer
  -1, // zoomMax
  7, // surfaces: world 1, map 2, minimap 4
  2000, // timeline length, ms
);

markers?.Flags('cap-1', true, true); // loop, draw through walls

// Keyframes: at (0..1), colour, scale, rotation, easing.
markers?.Key('cap-1', 0, '#ff3300', 1, 0, 4);
markers?.Key('cap-1', 1, '#ff3300', 1.6, 0, 4);

markers?.Commit('cap-1'); // registers the mappin and starts the timeline
```

Type declarations ship in `types/index.d.ts`, so a consumer can add the class to its
own `mp` global:

```ts
import type { MarkerSystem } from 'markers';
declare global {
  const mp: MpClient & { game: MpClient['game'] & { MarkerSystem?: MarkerSystem } };
}
```

`Begin`/`Style`/`Flags`/`Key` write the declaration, `Commit` registers or moves the
mappin and starts the timeline, and REDscript plays it. `Paint(id, color, scale,
rotation)` overrides the animated values once, outside the timeline; `SetVisible`
hides without unregistering; `Remove` and `Clear` clean up.

Sending `Begin` again resets the marker: keyframes are cleared and the timeline
restarts, so a resend is idempotent. `Flags` does not restart it.

## Icons

`icon` is a _texture part name_ of the vanilla `mappin_icons.inkatlas`
(`apartment`, `dynamic_event`, `wait`, `outpost`, `Hit`, `Allow`, `BackOut`, ...).
The same part is drawn on the world map, the minimap and in 3D — 3D only agrees
because the vanilla `UpdateIcon` body is skipped for our mappins. There is no custom
atlas and no `.archive`.

`types/index.d.ts` lists `MappinPart` and `MappinIcon`; any other name is accepted
too, and an empty part falls back to `apartment`. A part the client cannot resolve
draws nothing at all — `MapPin` behaved that way on the live atlas, which is why it
is not in the catalogue. Parts that ship with a DLC (`Dogtown` needs Phantom
Liberty) are listed; without the DLC that marker is simply blank.

`Texture(id, 'MappinIcons.<Name>')` sets the TweakDB icon instead. The engine then
draws that record on its own, so use it only when a TweakDB record fits better; it
replaces the part, it does not combine with it.

## Limits

- `distance` caps the marker's 3D visibility: past that many metres the addon hides
  the icon itself, so it works on any mappin type. `0` means unlimited; the default
  is 100. The world map and the minimap always draw it.
- `zoomMin`/`zoomMax` are in the world map's own zoom units
  (`WorldMapMenuGameController.GetCurrentZoom()`), where the number _decreases_ as
  the map zooms in: on the live map the six levels span roughly 11200 (widest) to
  2500 (closest). The addon reads the zoom on `OnZoomLevelChanged`, hides a marker
  outside its range with the map's own `PlayHideShowAnim`, and re-evaluates when the
  map reopens. Until the map reports a zoom, a marker with a range stays hidden.
  Zoom never affects the minimap or 3D.
- `surfaces` is recorded but not yet enforced: one mappin definition serves all
  three surfaces, because a filter group resolves one definition per variant.
- `throughWalls` defaults to false; a marker inside a building is invisible in 3D
  until it is set.
- Every `.reds` patch belongs to this addon: the map tooltip, the world-map and
  minimap controllers, the 3D mappin controllers. Removing the addon removes the
  markers.
- `mp.exports` is not used; the REDscript class is the contract.
- Validation lives in REDscript: an unknown colour is white, a non-positive scale
  is 1, a negative duration is 0, an empty icon is `apartment`.
- A timeline with a single keyframe is not an animation: the marker takes the values
  of that key and stays there.

## Development

```bash
pnpm --filter gangwar-markers test     # contract parity between MarkerSystem.reds and the types
pnpm exec cybermp build --no-browser  # compiles the .reds; the addon has no client bundle
pnpm exec cybermp check
pnpm exec cybermp pack markers --tarball
```

The REDscript half has no unit tests: `cybermp build` is its compile gate, and
behaviour is checked in game.

## License

MIT.
