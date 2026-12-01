/** biome-ignore-all format: This directive is preserved in the generated declaration. */
/**
 * Declarations for the `marker-system` addon (contract v5).
 *
 * Self-contained on purpose: no imports from `@cybermp/*-types`, so the same
 * file compiles against the official and the community type sets. The addon
 * itself is REDscript only; its npm package exports these types, not JavaScript.
 *
 * ```ts
 * import type { MpClient } from '@cybermp/client-types';
 * import type { MarkerSystem } from '@cybermp-community/marker-system';
 * declare global {
 *   const mp: MpClient & { game: MpClient['game'] & { MarkerSystem?: MarkerSystem } };
 * }
 * ```
 */

export interface MarkerSystem {
  /** Diagnostic string starting with `"markers v5 loaded"`. */
  Probe(): string;
  /** Contract version; bump together with the argument lists. */
  GetVersion(): number;

  /**
   * Prepares a marker for `Commit`. Repeating `Begin` clears the keyframes and resets the animation clock.
   * @param icon Texture part of `mappin_icons.inkatlas`; empty falls back to `apartment`.
   * @param color Hex colour. Invalid input is white; the renderer ignores alpha.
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
   * Rotation is in radians, 3D distance in metres (`0` means unlimited), and
   * duration in milliseconds (`0` disables the timeline).
   * Zoom bounds use `WorldMapMenuGameController.GetCurrentZoom()`: the number
   * decreases as you zoom in. Pass `-1` for either unbounded edge.
   * @param surfaceMask A change triggers re-registration on `Commit`, but does not restrict visibility.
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

  /** Set `throughWalls` before registration; changing it does not update the engine flag. */
  Flags(id: string, loop: boolean, throughWalls: boolean): boolean;

  /**
   * Keyframe at phase `at` (0..1, clamped). With no keys the marker keeps its
   * base values. With a positive duration and keys, REDscript samples the
   * timeline on its own tick. Add keys in ascending `at` order.
   * @param color Hex colour. The renderer ignores alpha.
   */
  Key(
    id: string,
    at: number,
    color: string,
    scale: number,
    rotation: number,
    easing: Easing,
  ): boolean;

  /** Moves an existing marker unless its mask changed. Registration restarts the timeline. */
  Commit(id: string): boolean;

  /**
   * Sets TweakDB icon metadata, e.g. `MappinIcons.QuestMappin`. The visible
   * atlas part is still the `icon` passed to `Begin`.
   */
  Texture(id: string, name: MappinIcon | string): boolean;

  /** Sets the base style (`color` is `0xAARRGGBB`). A positive duration and keys take precedence. */
  Paint(id: string, color: number, scale: number, rotation: number): boolean;

  Remove(id: string): void;
  SetVisible(id: string, visible: boolean): void;
  Clear(): void;
}

/** 0 linear, 1 in, 2 out, 3 in-out, 4 sine, 5 step. */
export type Easing = 0 | 1 | 2 | 3 | 4 | 5;

/** Texture parts of the vanilla `mappin_icons.inkatlas`. */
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

/** TweakDB mappin icons the game ships; any other `MappinIcons.*` also works. */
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
