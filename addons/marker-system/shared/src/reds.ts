/**
 * Types for the REDscript classes this addon compiles.
 *
 * Plain `.ts` with nothing but types on purpose: one file types this client
 * and every project that installs the addon. No engine imports, so the same
 * declarations compile against the official and the community type sets.
 *
 * Every method stays at eight arguments or fewer: the JS bridge crashes the
 * client on long argument lists, so a marker is described in four short calls.
 */
export interface MarkersBridge {
  /** `"markers v2 loaded"` when the REDscript half is compiled in. */
  Probe(): string;
  /** Contract version; bump together with the argument lists. */
  GetVersion(): number;

  /** Creates or updates the marker and its position, without registering it. */
  Begin(
    id: string,
    title: string,
    description: string,
    icon: string,
    x: number,
    y: number,
    z: number,
    color: number,
  ): boolean;

  /** Sets scale, rotation, display distance, zoom range, surfaces and duration. */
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

  /** Loop flag, through-walls drawing, and a reset of the timeline. */
  Flags(id: string, loop: boolean, keyCount: number, throughWalls: boolean): boolean;

  /** Registers the mappin, or moves/re-registers it if the surfaces changed. */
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
