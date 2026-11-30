import type { MpClient } from '@cybermp/client-types';
import type { MarkersBridge } from 'gangwar-markers-shared';

/**
 * `MarkersBridge` is compiled from `assets/reds/`, so it is absent from a
 * `--no-redscripts` build: the client treats it as optional and guards access
 * at runtime.
 */
declare global {
  const mp: MpClient & { game: MpClient['game'] & { MarkersBridge?: MarkersBridge } };
}
