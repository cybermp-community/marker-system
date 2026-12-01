import type { MpClient } from '@cybermp/client-types';
import type { MarkerSystem } from '../../../markers/shared/src/index';

declare global {
  const mp: MpClient & { game: MpClient['game'] & { MarkerSystem?: MarkerSystem } };
}
