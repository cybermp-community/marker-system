import { lerpColor } from './color.ts';
import { easingValue } from './easing.ts';
import type { NormalizedMarker } from './spec.ts';

export interface SampledValues {
  color: number;
  scale: number;
  rotation: number;
}

/** Position on the timeline for a marker that started `startedAt` ms ago. */
export function phaseOf(marker: NormalizedMarker, elapsedMs: number): number {
  if (marker.durationMs <= 0) return 0;
  const t = elapsedMs / marker.durationMs;
  if (!marker.loop) return Math.min(Math.max(t, 0), 1);
  const wrapped = t - Math.floor(t);
  return Math.min(wrapped, 1);
}

/**
 * Values at phase `t` (0..1): the keyframe pair is interpolated with the
 * easing of the earlier key. A marker without keyframes keeps its base values.
 */
export function resolveAt(marker: NormalizedMarker, t: number): SampledValues {
  const keys = marker.keys;
  if (keys.length === 0) {
    return { color: marker.color, scale: marker.scale, rotation: marker.rotation };
  }
  const first = keys[0] as (typeof keys)[number];
  const last = keys[keys.length - 1] as (typeof keys)[number];
  let from = first;
  let to = last;
  for (let index = 0; index < keys.length - 1; index++) {
    const current = keys[index] as (typeof keys)[number];
    const next = keys[index + 1] as (typeof keys)[number];
    if (t >= current.at && t <= next.at) {
      from = current;
      to = next;
      break;
    }
  }
  const span = to.at - from.at;
  const local = span > 0 ? (t - from.at) / span : 0;
  const eased = easingValue(from.easing, local);
  return {
    color: lerpColor(from.color, to.color, eased),
    scale: from.scale + (to.scale - from.scale) * eased,
    rotation: from.rotation + (to.rotation - from.rotation) * eased,
  };
}
