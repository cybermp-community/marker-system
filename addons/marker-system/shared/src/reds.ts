/**
 * Types for the REDscript classes this addon compiles.
 *
 * Plain `.ts` with nothing but types on purpose: one file types this client
 * and every project that installs the addon. No engine imports, so the same
 * declarations compile against the official and the community type sets.
 */
export interface MarkersBridge {
  /** `public static func Probe() -> String` */
  Probe(): string;
  /** `public static func GetVersion() -> Int32` */
  GetVersion(): number;
  Upsert(
    id: string,
    title: string,
    description: string,
    icon: string,
    x: number,
    y: number,
    z: number,
    color: number,
    scale: number,
    rotation: number,
    distance: number,
    zoomMin: number,
    zoomMax: number,
    surfaceMask: number,
    keyCount: number,
    durationMs: number,
    loop: boolean,
  ): boolean;
  SetKey(
    id: string,
    index: number,
    at: number,
    color: number,
    scale: number,
    rotation: number,
    easing: number,
  ): void;
  Remove(id: string): void;
  SetVisible(id: string, visible: boolean): void;
  Clear(): void;
}
