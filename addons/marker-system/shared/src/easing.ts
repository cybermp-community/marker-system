import type { Easing } from './spec.ts';

const clamp = (t: number): number => Math.min(Math.max(t, 0), 1);

/**
 * Easing curves available to a timeline. Values are the integers the bridge
 * passes to REDscript, so their order is part of the public contract.
 */
export function easingValue(easing: Easing, t: number): number {
  const x = clamp(t);
  switch (easing) {
    case 1:
      return x * x;
    case 2:
      return 1 - (1 - x) * (1 - x);
    case 3:
      return x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x);
    case 4:
      return (1 - Math.cos(Math.PI * x)) / 2;
    case 5:
      return x >= 1 ? 1 : 0;
    default:
      return x;
  }
}
