/** biome-ignore-all format: This directive is preserved in the generated declaration. */
/**
 * Declarations for the `marker-system` addon (contract v8).
 *
 * Self-contained on purpose: no imports from `@cybermp/*-types`, so the same
 * file compiles against the official and the community type sets. The addon
 * itself runs in REDscript; its npm package ships these declarations and no JavaScript.
 *
 * ```ts
 * import type { MpClient } from '@cybermp/client-types';
 * import type { MarkerSystem } from '@cybermp-community/marker-system';
 * declare global {
 *   const mp: MpClient & { game: MpClient['game'] & { MarkerSystem?: MarkerSystem } };
 * }
 * ```
 */

/**
 * The valid `surfaceMask` values for `Style`: `1` 3D world, `2` world map,
 * `4` minimap, and the combinations `3`, `5`, `6` and `7` (`7` is all surfaces
 * and the default for a new marker).
 *
 * The npm package ships declarations only, so this is a type, not a value:
 * pass the numbers themselves, or define your own constants.
 */
export type MarkerSurface = 1 | 2 | 4 | 5 | 6 | 7;

/** Client API exposed as `mp.game.MarkerSystem` after the game loads. */
export interface MarkerSystem {
  /** Reports whether the registry is available and, if so, its marker counts and last map zoom. */
  Probe(): string;
  /** Returns the bridge contract version (currently `8`). */
  GetVersion(): number;

  /**
   * Prepares a marker for `Commit`. Reusing an ID clears its keyframes and resets the animation clock.
   * @param id Marker ID in the shared registry. Prefix it to avoid collisions between resources.
   * @param title World-map tooltip title. An empty string hides the title.
   * @param description World-map tooltip body. If both text fields are empty, there is no tooltip.
   * @param icon Texture part of `mappin_icons.inkatlas`; empty falls back to `apartment`.
   * @param x World X coordinate.
   * @param y World Y coordinate.
   * @param z World Z coordinate (height).
   * @param color `#rgb`, `#rrggbb` or `#rrggbbaa`. The `#` is optional. Invalid input is white; alpha does not affect rendering.
   * @returns `false` if the registry is unavailable.
   */
  Begin(
    id: string,
    title: string,
    description: string,
    icon: MappinPart | string,
    x: number,
    y: number,
    z: number,
    color: string,
  ): boolean;

  /**
   * Sets the base style and visibility limits. Map zoom values decrease as you zoom in.
   * @param id ID passed to `Begin`.
   * @param scale Size multiplier. Values at or below `0` fall back to `1`.
   * @param rotation Angle in radians.
   * @param distance Visibility radius in metres in the 3D world. Values at or below `0` are unlimited. Use {@link MarkerSystem.Distance | Distance} to limit the map separately.
   * @param zoomMin Inclusive lower map zoom bound. Use `-1` for no lower bound.
   * @param zoomMax Inclusive upper map zoom bound. Use `-1` for no upper bound.
   * @param surfaceMask Integer mask from `1` to `7` (see {@link MarkerSurface}). A change takes effect on `Commit` and triggers re-registration. Distance, zoom and `SetVisible` still apply.
   * @param durationMs Timeline duration in milliseconds. Values at or below `0` disable the timeline.
   * @returns `false` if the registry is unavailable, the ID is unknown, or the mask received by the bridge is out of range.
   */
  Style(
    id: string,
    scale: number,
    rotation: number,
    distance: number,
    zoomMin: number,
    zoomMax: number,
    surfaceMask: number,
    durationMs: number,
  ): boolean;

  /**
   * Sets the visibility radius in metres per surface group.
   * @param id ID passed to `Begin`.
   * @param world 3D world radius. Values at or below `0` are unlimited.
   * @param map World map and minimap radius. Values at or below `0` are unlimited.
   * @returns `false` if the registry is unavailable or the ID is unknown.
   */
  Distance(id: string, world: number, map: number): boolean;

  /**
   * Sets the inner visibility radius in metres per surface group: the marker is
   * hidden while the player is closer than that radius. `0` keeps no minimum,
   * so a marker with only a `Distance` limit shows from the centre outwards.
   * Use it to keep a marker out of the way once the player is inside the area
   * it marks while still showing it from farther away.
   * @param id ID passed to `Begin`.
   * @param world 3D world inner radius. Values at or below `0` are no minimum.
   * @param map World map and minimap inner radius. Values at or below `0` are no minimum.
   * @returns `false` if the registry is unavailable or the ID is unknown.
   */
  Near(id: string, world: number, map: number): boolean;

  /**
   * Sets the loop and occlusion options.
   * @param id ID passed to `Begin`.
   * @param loop Whether to repeat the timeline. Without looping, it holds its final values.
   * @param throughWalls Whether the 3D marker can show through walls. The engine reads this at registration.
   * @returns `false` if the registry is unavailable or the ID is unknown.
   */
  Flags(id: string, loop: boolean, throughWalls: boolean): boolean;

  /**
   * Appends a keyframe. Add keys in ascending `at` order. The timeline needs a positive duration and at least one key.
   * @param id ID passed to `Begin`.
   * @param at Position in the timeline, clamped to `0` (start) through `1` (end).
   * @param color Same hex formats and fallback as {@link MarkerSystem.Begin | Begin}.
   * @param scale Size multiplier at this keyframe.
   * @param rotation Angle in radians at this keyframe.
   * @param easing Interpolation from this keyframe to the next.
   * @returns `false` if the registry is unavailable or the ID is unknown.
   */
  Key(
    id: string,
    at: number,
    color: string,
    scale: number,
    rotation: number,
    easing: Easing,
  ): boolean;

  /**
   * Registers a new marker or moves an existing one. A changed mask triggers re-registration.
   * Registration restarts the timeline; moving the marker does not.
   * @param id ID passed to `Begin`.
   * @returns `false` if the ID is unknown or the registry or engine mappin system is unavailable.
   */
  Commit(id: string): boolean;

  /**
   * Sets TweakDB icon metadata. It does not replace the atlas part used for drawing.
   * @param id ID passed to `Begin`.
   * @param name TweakDB icon name, for example `MappinIcons.QuestMappin`.
   * @returns `false` if the registry is unavailable, the marker ID is unknown, or the engine rejects the TweakDB ID.
   */
  Texture(id: string, name: MappinIcon | string): boolean;

  /**
   * Updates the base style and refreshes the marker. A timeline with a positive duration and keys takes precedence.
   * @param id ID passed to `Begin`.
   * @param color Packed `0xAARRGGBB` number. Alpha does not affect rendering.
   * @param scale Size multiplier. Values at or below `0` fall back to `1`.
   * @param rotation Angle in radians.
   * @returns `false` if the registry is unavailable or the ID is unknown.
   */
  Paint(id: string, color: number, scale: number, rotation: number): boolean;

  /**
   * Removes one marker. An unknown ID is ignored.
   * @param id ID passed to `Begin`.
   */
  Remove(id: string): void;
  /**
   * Hides or shows a registered marker without removing it. An unknown ID is ignored.
   * @param id ID passed to `Begin`.
   * @param visible Whether the marker is active. Distance and zoom limits still apply.
   */
  SetVisible(id: string, visible: boolean): void;
  /** Removes every marker in the shared registry, including those created by other resources. */
  Clear(): void;
}

/** 0 linear, 1 in, 2 out, 3 in-out, 4 sine, 5 step. */
export type Easing = 0 | 1 | 2 | 3 | 4 | 5;

/** Known parts of `mappin_icons.inkatlas`. `Dogtown` requires Phantom Liberty. */
export type MappinPart =
  | 'apartment'
  | 'dynamic_event'
  | 'wait'
  | 'outpost'
  | 'Hit'
  | 'Allow'
  | 'BackOut'
  | 'asterix'
  | 'map_bounty'
  | 'Distract'
  | 'TakeControl'
  | 'Techie'
  | 'Solo'
  | 'Netrunner'
  | 'GetIn'
  | 'devil_horns'
  | 'Cool'
  | 'Reflex'
  | 'LifepathCorpo'
  | 'LifepathNomad'
  | 'LifepathStreetKid'
  | 'danger'
  | 'codex_character'
  | 'QuestSuccess'
  | 'QuestSuccessPopup'
  | 'QuestionMark'
  | 'FastTravel'
  | 'Dogtown';

/** Built-in TweakDB icon names for `Texture` metadata. They do not select the rendered icon. */
export type MappinIcon =
  | 'MappinIcons.BackdoorDeviceMappin'
  | 'MappinIcons.BiohazardGrenadeMappin'
  | 'MappinIcons.ClueLaterMappin'
  | 'MappinIcons.ClueMappin'
  | 'MappinIcons.ControlPanleDeviceMappin'
  | 'MappinIcons.CuttingGrenadeMappin'
  | 'MappinIcons.DistractMappin'
  | 'MappinIcons.DropPointMappin'
  | 'MappinIcons.EMPGrenadeMappin'
  | 'MappinIcons.EnemyNetrunnerMappin'
  | 'MappinIcons.ExplosiveDevice'
  | 'MappinIcons.FastTravelMappin'
  | 'MappinIcons.FlashbangGrenadeMappin'
  | 'MappinIcons.GenericDeviceMappin'
  | 'MappinIcons.GrenadeMappin'
  | 'MappinIcons.HackableDeviceMappin'
  | 'MappinIcons.HideBodyMappin'
  | 'MappinIcons.IncendiaryGrenadeMappin'
  | 'MappinIcons.InteractiveDeviceMappin'
  | 'MappinIcons.LootAmmoGenericMappin'
  | 'MappinIcons.LootMappin'
  | 'MappinIcons.LootMappinIconic'
  | 'MappinIcons.NPCMappin'
  | 'MappinIcons.PhoneCallMappin'
  | 'MappinIcons.PlayerStashMappin'
  | 'MappinIcons.QuestMappin'
  | 'MappinIcons.ReconGrenadeMappin'
  | 'MappinIcons.ShardMappin'
  | 'MappinIcons.SmokeGrenadeMappin'
  | 'MappinIcons.WardrobeMappin';
