import { parseColor } from './color.ts';
import { DEFAULT_MAPPIN_ICON, DEFAULT_MAPPIN_PART } from './icons.ts';

/** Integer easing ids passed to REDscript; the order is part of the contract. */
export type Easing = 0 | 1 | 2 | 3 | 4 | 5;

export interface Keyframe {
  /** Position on the timeline, 0..1. */
  at: number;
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
  icon: string;
  title?: string;
  description?: string;
  color?: string;
  scale?: number;
  rotation?: number;
  distance?: number;
  /** TweakDB mappin icon name (`MappinIcons.*`); any record works. */
  textureId?: string;
  /** Draw the marker through walls and props. Defaults to false. */
  throughWalls?: boolean;
  zoom?: { min?: number; max?: number };
  surfaces?: { world?: boolean; map?: boolean; minimap?: boolean };
  timeline?: Timeline;
}

export interface NormalizedKeyframe {
  at: number;
  color: number;
  scale: number;
  rotation: number;
  easing: Easing;
}

export interface NormalizedMarker {
  id: string;
  x: number;
  y: number;
  z: number;
  icon: string;
  title: string;
  description: string;
  color: number;
  scale: number;
  rotation: number;
  distance: number;
  throughWalls: boolean;
  textureId: string;
  zoomMin: number;
  zoomMax: number;
  surfaceMask: number;
  keys: NormalizedKeyframe[];
  durationMs: number;
  loop: boolean;
  visible: boolean;
  warnings: string[];
}

export const DEFAULT_COLOR = 0xffffffff;
export const DEFAULT_SCALE = 1;
export const DEFAULT_DISTANCE = 100;
export const FALLBACK_ICON = DEFAULT_MAPPIN_PART;
export const UNBOUNDED_ZOOM = -1;
export const SURFACE_WORLD = 1;
export const SURFACE_MAP = 2;
export const SURFACE_MINIMAP = 4;
export const ALL_SURFACES = SURFACE_WORLD | SURFACE_MAP | SURFACE_MINIMAP;

/** Maps the optional surface flags onto the bridge bit mask; absent means "all". */
export function surfaceMaskOf(surfaces: MarkerSpec['surfaces']): number {
  if (!surfaces) return ALL_SURFACES;
  return (
    (surfaces.world ? SURFACE_WORLD : 0) |
    (surfaces.map ? SURFACE_MAP : 0) |
    (surfaces.minimap ? SURFACE_MINIMAP : 0)
  );
}

/**
 * Turns a loose marker declaration into the exact values the bridge and the
 * REDscript system work with: defaults applied, colour packed, keyframes
 * resolved against the values they inherit, and anything questionable
 * reported in `warnings` instead of thrown.
 */
export function normalizeSpec(spec: MarkerSpec): NormalizedMarker {
  const warnings: string[] = [];

  let color = DEFAULT_COLOR;
  if (spec.color !== undefined) {
    const parsed = parseColor(spec.color);
    if (parsed === 0) {
      warnings.push(`color "${spec.color}" is not a hex colour, using #ffffff`);
    } else {
      color = parsed;
    }
  }

  let scale = spec.scale ?? DEFAULT_SCALE;
  if (!(scale > 0)) {
    warnings.push(`scale ${spec.scale} is not positive, using 1`);
    scale = DEFAULT_SCALE;
  }

  const rotation = spec.rotation ?? 0;
  let icon = spec.icon?.trim() ?? '';
  if (icon === '') {
    warnings.push(`icon is empty, using ${FALLBACK_ICON}`);
    icon = FALLBACK_ICON;
  }
  const distance =
    spec.distance !== undefined && spec.distance > 0 ? spec.distance : DEFAULT_DISTANCE;
  if (spec.distance !== undefined && !(spec.distance > 0)) {
    warnings.push(`distance ${spec.distance} is not positive, using ${DEFAULT_DISTANCE}`);
  }

  const zoomMin = spec.zoom?.min ?? UNBOUNDED_ZOOM;
  const zoomMax = spec.zoom?.max ?? UNBOUNDED_ZOOM;
  if (zoomMin !== UNBOUNDED_ZOOM && zoomMax !== UNBOUNDED_ZOOM && zoomMin > zoomMax) {
    warnings.push(`zoom min ${zoomMin} is above max ${zoomMax}, the range never shows`);
  }

  const keys: NormalizedKeyframe[] = [];
  let durationMs = 0;
  let loop = true;
  if (spec.timeline) {
    durationMs = spec.timeline.durationMs;
    loop = spec.timeline.loop ?? true;
    let cursorColor = color;
    let cursorScale = scale;
    let cursorRotation = rotation;
    for (const [index, key] of spec.timeline.keys.entries()) {
      if (key.color !== undefined) {
        const parsed = parseColor(key.color);
        if (parsed === 0) {
          warnings.push(`keyframe ${index} colour "${key.color}" is not a hex colour, inheriting`);
        } else {
          cursorColor = parsed;
        }
      }
      if (key.scale !== undefined) {
        if (key.scale > 0) {
          cursorScale = key.scale;
        } else {
          warnings.push(`keyframe ${index} scale ${key.scale} is not positive, inheriting`);
        }
      }
      if (key.rotation !== undefined) cursorRotation = key.rotation;
      if (key.at < 0 || key.at > 1) {
        warnings.push(`keyframe ${index} at ${key.at} is outside 0..1, clamped`);
      }
      keys.push({
        at: Math.min(Math.max(key.at, 0), 1),
        color: cursorColor,
        scale: cursorScale,
        rotation: cursorRotation,
        easing: key.easing ?? 0,
      });
    }
    if (keys.length === 1) {
      warnings.push('a single keyframe is inert: the marker stays at its base values');
      keys.length = 0;
      durationMs = 0;
    } else if (keys.length === 0 || durationMs <= 0) {
      warnings.push('timeline is inert: it needs at least one keyframe and a positive duration');
      keys.length = 0;
      durationMs = 0;
    }
  }

  return {
    id: spec.id,
    x: spec.x,
    y: spec.y,
    z: spec.z,
    icon,
    title: spec.title ?? '',
    description: spec.description ?? '',
    color,
    scale,
    rotation,
    distance,
    throughWalls: spec.throughWalls ?? false,
    textureId: spec.textureId ?? DEFAULT_MAPPIN_ICON,
    zoomMin,
    zoomMax,
    surfaceMask: surfaceMaskOf(spec.surfaces),
    keys,
    durationMs,
    loop,
    visible: true,
    warnings,
  };
}
