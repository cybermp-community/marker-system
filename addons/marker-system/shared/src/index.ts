/**
 * Declarations for the `markers` addon (contract v5).
 *
 * Self-contained on purpose: no imports from `@cybermp/*-types`, so the same
 * file compiles against the official and the community type sets. The addon
 * itself is REDscript only; this file is the published surface.
 *
 * ```ts
 * import type { MarkersBridge } from 'markers';
 * declare global {
 *   const mp: MpClient & { game: MpClient['game'] & { MarkersBridge?: MarkersBridge } };
 * }
 * ```
 */

export interface MarkersBridge {
  /** `"markers v5 loaded"` when the REDscript half is compiled in. */
  Probe(): string;
  /** Contract version; bump together with the argument lists. */
  GetVersion(): number;

  /**
   * Creates or resets the marker. Sending it again clears keyframes and
   * restarts the timeline. Every method stays at eight arguments or fewer: the
   * JS bridge crashes the client on longer argument lists.
   */
  Begin(
    id: string,
    title: string,
    description: string,
    /** Texture part of `mappin_icons.inkatlas`; empty falls back to `apartment`. */
    icon: MappinPart | string,
    x: number,
    y: number,
    z: number,
    /** `#rgb`, `#rrggbb` or `#rrggbbaa`; anything else is white. */
    color: string,
  ): boolean;

  /** Scale, rotation, display distance, world-map zoom range, surfaces, duration. */
  Style(
    id: string,
    scale: number,
    rotation: number,
    distance: number,
    zoomMin: number,
    zoomMax: number,
    /** `world = 1`, `map = 2`, `minimap = 4`. */
    surfaceMask: number,
    /**
     * Timeline length. `zoomMin`/`zoomMax` are in the map's own zoom units
     * (`WorldMapMenuGameController.GetCurrentZoom()`): the value *decreases* as
     * the map zooms in — measured on the live map, the six levels span roughly
     * 11200 (widest) to 2500 (closest). `-1` means no bound; zoom affects the
     * world map only.
     */
    durationMs: number,
  ): boolean;

  /** Loop flag and through-walls drawing. */
  Flags(id: string, loop: boolean, throughWalls: boolean): boolean;

  /**
   * Keyframe at phase `at` (0..1, clamped). With no keys the marker keeps its
   * base values; with keys REDscript interpolates every frame on its own.
   */
  Key(
    id: string,
    at: number,
    /** `#rgb`, `#rrggbb` or `#rrggbbaa`. */
    color: string,
    scale: number,
    rotation: number,
    easing: Easing,
  ): boolean;

  /** Registers the mappin, or moves/re-registers it when the surfaces changed. */
  Commit(id: string): boolean;

  /** Any TDBID mappin icon name, e.g. `MappinIcons.QuestMappin`. */
  Texture(id: string, name: MappinIcon | string): boolean;

  /** Recolours, rescales or rotates a committed marker right now. */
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
  | 'MapPin'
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
