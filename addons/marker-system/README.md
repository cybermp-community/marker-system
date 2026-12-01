<h1 align="center">Marker System</h1>

<p align="center">Custom markers for the CyberMP world map, minimap, and 3D world.</p>

<p align="center">English | <a href="./README.ru.md">Русский</a></p>

## Quick start

From the root of a project that uses `@cybermp-community/resource-builder`:

```sh
pnpm exec cybermp add @cybermp-community/marker-system
pnpm exec cybermp build
```

In a client resource with `use_game_natives = true`, run this after the game
loads and `mp.game.MarkerSystem` is available. Pass the marker's world coordinates
to `addMarker`:

```ts
function addMarker(x: number, y: number, z: number) {
  const markers = mp.game.MarkerSystem;
  if (!markers) return false;

  return (
    markers.Begin('outpost', 'Outpost', '', 'outpost', x, y, z, '#ff3300') &&
    markers.Commit('outpost')
  );
}
```

The marker appears at those coordinates on every surface, with no distance
limit. Hover over it on the world map to see its title.

For TypeScript, import `MarkerSystem` from `@cybermp-community/marker-system` and
add `MarkerSystem?: MarkerSystem` to `mp.game` in your client's `global.d.ts`.

## Marker options

- Use `Style` before `Commit` to set the scale, rotation in radians, 3D visibility
  radius in metres, world-map zoom bounds, and animation duration in milliseconds.
  Use `0` for no limit (the default) and `-1` for an open zoom bound. Smaller zoom
  values mean a closer view.
- Use `Distance` to limit the map separately: `Distance(id, world, map)` sets the
  3D radius and the world-map/minimap radius independently, each in metres, with
  `0` for no limit on that surface. Past the radius the marker is hidden and, on
  the map, cannot be selected.
- Use `Near` for an inner hole: `Near(id, world, map)` hides the marker while
  the player is closer than that radius on each surface, `0` for no minimum.
  A capture area can therefore show from its edge out to 50 m and stay out of
  the way once the player stands inside it: `Distance(id, 50, 0)` with
  `Near(id, radius, 0)`.
- Pass `surfaceMask` to `Style` to choose where the marker draws: `1` for the 3D
  world, `2` for the world map, `4` for the minimap. Combine them with `|` (`3`,
  `5`, `6`, and `7` for all three), which is also the default for a marker that
  never calls `Style`. The mask applies on `Commit` and does not bypass the
  distance limit, map zoom bounds, or `SetVisible`. `MarkerSurface` is the union
  type of valid masks; the package ships declarations only, so pass the numbers
  or define your own constants.
- Use `Key` to animate colour, scale, and rotation. Add keyframes in ascending
  order of `at`, from `0` to `1`. Each key's easing applies to the segment that
  starts at that key.
- Set `throughWalls` with `Flags` before registration. Changing it on an already
  registered marker does not update the engine flag.
- Choose an icon from `mappin_icons.inkatlas`. An empty name uses `apartment`.
  `Texture` does not replace the atlas icon. Use `#rgb` or `#rrggbb` for colour;
  the renderer ignores alpha.
- `Paint` updates the base style and takes a packed `0xAARRGGBB` colour.
  A timeline with a positive duration and at least one key takes precedence.
- Repeating `Begin` clears the keyframes and resets the animation clock.
  `Commit` starts the clock on registration; moving an existing marker with
  `Commit` does not restart it.
- `Commit` on an already registered marker also re-applies its title, icon,
  colour and scale to the views that are showing it. Change the data with
  `Begin` and commit again; no map reopen or walking away is needed.
- Use `SetVisible` to hide or show a marker without removing it. `Remove` deletes
  one marker; `Clear` deletes all markers managed by this addon.

## License

[MIT](./LICENSE).
