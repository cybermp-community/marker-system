import { type MarkerSpec, type NormalizedMarker, normalizeSpec } from 'gangwar-markers-shared';

/**
 * The REDscript bridge, as this addon calls it. Every method stays at eight
 * arguments or fewer: the JS bridge crashes the client on long argument lists,
 * so a declaration is staged as Begin -> Style -> Flags -> Commit.
 */
export interface MarkersBridgePort {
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
  /** Recolours/rescales/resizes an already-committed marker right now. */
  Paint(id: string, color: number, scale: number, rotation: number): boolean;
  /** Fills keyframe `index`; REDscript interpolates the timeline itself. */
  SetKey(
    id: string,
    index: number,
    at: number,
    color: number,
    scale: number,
    rotation: number,
    easing: number,
  ): void;
  Commit(id: string): boolean;
  Remove(id: string): void;
  SetVisible(id: string, visible: boolean): void;
  Clear(): void;
  GetVersion(): number;
}

export interface MarkersApi {
  upsert(spec: MarkerSpec): boolean;
  update(id: string, patch: Partial<MarkerSpec>): boolean;
  remove(id: string): void;
  setVisible(id: string, visible: boolean): void;
  clear(): void;
}

interface Entry {
  spec: MarkerSpec;
  norm: NormalizedMarker;
}

/**
 * Mirrors what the REDscript system knows and sends only the commands that
 * change it. Nothing here runs per frame: the animation timer lives in
 * REDscript, and a marker's declaration is resent only when it changes.
 */
export function createMarkers(
  port: MarkersBridgePort,
  onWarning?: (warnings: string[]) => void,
): MarkersApi {
  const entries = new Map<string, Entry>();

  function send(norm: NormalizedMarker): void {
    port.Begin(
      norm.id,
      norm.title,
      norm.description,
      norm.icon,
      norm.x,
      norm.y,
      norm.z,
      norm.color,
    );
    port.Style(
      norm.id,
      norm.scale,
      norm.rotation,
      norm.distance,
      norm.zoomMin,
      norm.zoomMax,
      norm.surfaceMask,
      norm.durationMs,
    );
    port.Flags(norm.id, norm.loop, norm.keys.length, norm.throughWalls);
    port.Commit(norm.id);
    for (const [index, key] of norm.keys.entries()) {
      port.SetKey(norm.id, index, key.at, key.color, key.scale, key.rotation, key.easing);
    }
  }

  function commit(spec: MarkerSpec): boolean {
    const previous = entries.get(spec.id);
    const norm = normalizeSpec(spec);
    norm.visible = previous?.norm.visible ?? true;

    if (previous && sameState(previous.norm, norm)) {
      entries.set(spec.id, { spec, norm });
      return false;
    }
    if (norm.warnings.length > 0) onWarning?.(norm.warnings);
    send(norm);
    entries.set(spec.id, { spec, norm });
    return true;
  }

  return {
    upsert(spec) {
      return commit(spec);
    },
    update(id, patch) {
      const previous = entries.get(id);
      const merged: MarkerSpec = { ...(previous?.spec ?? ({ id } as MarkerSpec)), ...patch, id };
      return commit(merged);
    },
    remove(id) {
      if (!entries.delete(id)) return;
      port.Remove(id);
    },
    setVisible(id, visible) {
      const entry = entries.get(id);
      if (!entry || entry.norm.visible === visible) return;
      entry.norm.visible = visible;
      port.SetVisible(id, visible);
    },
    clear() {
      entries.clear();
      port.Clear();
    },
  };
}

/** Compares everything the bridge receives; `visible` is sent by its own command. */
function sameState(a: NormalizedMarker, b: NormalizedMarker): boolean {
  return (
    a.title === b.title &&
    a.description === b.description &&
    a.icon === b.icon &&
    a.x === b.x &&
    a.y === b.y &&
    a.z === b.z &&
    a.color === b.color &&
    a.scale === b.scale &&
    a.rotation === b.rotation &&
    a.distance === b.distance &&
    a.throughWalls === b.throughWalls &&
    a.zoomMin === b.zoomMin &&
    a.zoomMax === b.zoomMax &&
    a.surfaceMask === b.surfaceMask &&
    a.durationMs === b.durationMs &&
    a.loop === b.loop &&
    a.keys.length === b.keys.length &&
    a.keys.every((key, index) => {
      const other = b.keys[index];
      return (
        other !== undefined &&
        key.at === other.at &&
        key.color === other.color &&
        key.scale === other.scale &&
        key.rotation === other.rotation &&
        key.easing === other.easing
      );
    })
  );
}
