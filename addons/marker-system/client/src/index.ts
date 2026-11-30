export type { MarkersApi, MarkersBridgePort } from './client.ts';
export { createMarkers } from './client.ts';
export { type MarkersEvents, type MountedMarkers, mountMarkers } from './mount.ts';

import { type MountedMarkers, mountMarkers } from './mount.ts';

/**
 * Binds the facade to the running game: the REDscript bridge, the resource
 * lifecycle and the console. Nothing is created here — the addon has no
 * markers of its own, it only exposes the API to other resources.
 */
export function createAddonMarkers(): MountedMarkers | null {
  return mountMarkers(mp.game.MarkersBridge, mp.events, (message) => {
    console.warn(`[markers] ${message}`);
  });
}
