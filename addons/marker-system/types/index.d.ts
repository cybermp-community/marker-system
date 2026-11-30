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
  /** `"markers v1 loaded"` when the REDscript half is compiled in. */
  Probe(): string;
  /** Contract version; bump together with the argument list. */
  GetVersion(): number;

  /** Creates or updates a marker; it resets that marker's keyframes. */
  Upsert(
    id: string,
    title: string,
    description: string,
    icon: string,
    x: number,
    y: number,
    z: number,
    /** `(a << 24) | (r << 16) | (g << 8) | b`; `0` means "not set". */
    color: number,
    scale: number,
    rotation: number,
    /** Metres; the marker hides beyond it in the 3D world. */
    distance: number,
    /** World-map zoom levels, inclusive; `-1` means unbounded. */
    zoomMin: number,
    zoomMax: number,
    /** `world = 1`, `map = 2`, `minimap = 4`. */
    surfaceMask: number,
    keyCount: number,
    /** Timeline length in milliseconds; `0` for a static marker. */
    durationMs: number,
    loop: boolean,
  ): boolean;

  /** Fills keyframe `index` (0..keyCount-1) of an existing marker. */
  SetKey(
    id: string,
    index: number,
    /** Position on the timeline, 0..1. */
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
  zoom?: { min?: number; max?: number };
  surfaces?: { world?: boolean; map?: boolean; minimap?: boolean };
  timeline?: Timeline;
}
