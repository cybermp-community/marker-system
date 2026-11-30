import { createMarkers, type MarkersApi, type MarkersBridgePort } from './client.ts';

/** The slice of `mp.events` the addon needs. */
export interface MarkersEvents {
  on(event: 'resourceStop', handler: () => void): void;
}

export interface MountedMarkers {
  markers: MarkersApi;
}

/**
 * Wires the facade to a bridge and to the resource lifecycle. Exported apart
 * from the global `mp` so it can be tested: the addon's own entry point calls
 * it with `mp.game.MarkersBridge` and `mp.events`.
 *
 * Warnings from normalization go to `warn` once per changed declaration; a
 * `--no-redscripts` build (no bridge) warns once and returns `null`.
 */
export function mountMarkers(
  bridge: MarkersBridgePort | undefined,
  events: MarkersEvents,
  warn: (message: string) => void,
): MountedMarkers | null {
  if (!bridge) {
    warn('MarkersBridge is missing from this build (compiled without --no-redscripts?)');
    return null;
  }
  const markers = createMarkers(bridge, (warnings) => {
    for (const warning of warnings) warn(warning);
  });
  events.on('resourceStop', () => markers.clear());
  return { markers };
}
