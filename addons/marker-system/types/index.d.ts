/**
 * Declarations for the `markers` addon.
 *
 * Self-contained on purpose: no imports from `@cybermp/*-types`, so the same
 * file compiles against the official and the community type sets.
 *
 * ```ts
 * import type { MarkersBridge } from 'markers';
 * declare global {
 *   const mp: MpClient & { game: MpClient['game'] & { MarkersBridge?: MarkersBridge } };
 * }
 * ```
 */

export interface MarkersBridge {
  /** `"markers v2 loaded"` when the REDscript half is compiled in. */
  Probe(): string;
  /** Contract version; bump together with the argument lists. */
  GetVersion(): number;

  /**
   * Creates or updates the marker and its position, without registering it.
   * Every method stays at eight arguments or fewer: the JS bridge crashes the
   * client on longer argument lists.
   */
  Begin(
    id: string,
    title: string,
    description: string,
    icon: string,
    x: number,
    y: number,
    z: number,
    /** `(a << 24) | (r << 16) | (g << 8) | b`; `0` means "not set". */
    color: number,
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
    durationMs: number,
  ): boolean;

  /** Loop flag, through-walls drawing; also clears the timeline for `SetKey`. */
  Flags(id: string, loop: boolean, keyCount: number, throughWalls: boolean): boolean;

  /** Registers the mappin, or moves/re-registers it when the surfaces changed. */
  Commit(id: string): boolean;

  /** Recolours, rescales or rotates a committed marker right now. */
  Paint(id: string, color: number, scale: number, rotation: number): boolean;

  /** Fills keyframe `index`; REDscript interpolates the timeline itself. */
  SetKey(
    id: string,
    index: number,
    at: number,
    color: number,
    scale: number,
    rotation: number,
    /** `0 linear, 1 easeIn, 2 easeOut, 3 easeInOut, 4 sine, 5 step`. */
    easing: number,
  ): void;

  Remove(id: string): void;
  SetVisible(id: string, visible: boolean): void;
  Clear(): void;
}

export type Easing = 0 | 1 | 2 | 3 | 4 | 5;

export interface Keyframe {
  at: number;
  /** Hex colour; omitted fields inherit from the previous keyframe. */
  color?: string;
  scale?: number;
  rotation?: number;
  easing?: Easing;
}

export interface Timeline {
  durationMs: number;
  loop?: boolean;
  keys: Keyframe[];
}

export interface MarkerSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  /** Texture part name from `mappin_icons.inkatlas`. */
  icon: string;
  title?: string;
  /** Non-empty description makes the world-map tooltip show it on hover. */
  description?: string;
  color?: string;
  scale?: number;
  rotation?: number;
  distance?: number;
  /** Draw the marker through walls and props. Defaults to false. */
  throughWalls?: boolean;
  zoom?: { min?: number; max?: number };
  surfaces?: { world?: boolean; map?: boolean; minimap?: boolean };
  timeline?: Timeline;
}
