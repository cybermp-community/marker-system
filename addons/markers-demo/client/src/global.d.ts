import type { MpClient } from '@cybermp/client-types';

/**
 * The `markers` addon's public contract, written here by hand: the demo does
 * not import the addon, it only calls `mp.game.MarkersBridge`. Any project
 * that installs `markers` does the same and gets typed calls for free.
 */
export interface MarkersBridgeDemo {
  Probe(): string;
  GetVersion(): number;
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
  Flags(id: string, loop: boolean, keyCount: number, throughWalls: boolean): boolean;
  Commit(id: string): boolean;
  Paint(id: string, color: number, scale: number, rotation: number): boolean;
  SetKey(
    id: string,
    index: number,
    at: number,
    color: number,
    scale: number,
    rotation: number,
    easing: number,
  ): void;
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

declare global {
  const mp: MpClient & { game: MpClient['game'] & { MarkersBridge?: MarkersBridgeDemo } };
}
