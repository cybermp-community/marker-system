/**
 * Packs a hex colour into the uint32 the REDscript bridge expects:
 * `(a << 24) | (r << 16) | (g << 8) | b`. `0` means "not set" and is never a
 * valid packed colour because it would be fully transparent.
 */
export function parseColor(input: string): number {
  const hex = input.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]+$/.test(hex)) return 0;

  if (hex.length === 3) {
    const [r, g, b] = hex.split('');
    return pack(
      0xff,
      Number.parseInt(`${r}${r}`, 16),
      Number.parseInt(`${g}${g}`, 16),
      Number.parseInt(`${b}${b}`, 16),
    );
  }
  if (hex.length === 6) {
    return pack(
      0xff,
      Number.parseInt(hex.slice(0, 2), 16),
      Number.parseInt(hex.slice(2, 4), 16),
      Number.parseInt(hex.slice(4, 6), 16),
    );
  }
  if (hex.length === 8) {
    return pack(
      Number.parseInt(hex.slice(6, 8), 16),
      Number.parseInt(hex.slice(0, 2), 16),
      Number.parseInt(hex.slice(2, 4), 16),
      Number.parseInt(hex.slice(4, 6), 16),
    );
  }
  return 0;
}

function pack(a: number, r: number, g: number, b: number): number {
  return ((a << 24) | (r << 16) | (g << 8) | b) >>> 0;
}

/** Splits a packed colour back into 0..1 channels for tests and diagnostics. */
export function unpackColor(value: number): { r: number; g: number; b: number; a: number } {
  return {
    a: ((value >>> 24) & 0xff) / 255,
    r: ((value >>> 16) & 0xff) / 255,
    g: ((value >>> 8) & 0xff) / 255,
    b: (value & 0xff) / 255,
  };
}

/** Packs 0..1 channels back into the bridge uint32. */
export function packColor(r: number, g: number, b: number, a = 1): number {
  const byte = (value: number) => Math.max(0, Math.min(255, Math.round(value * 255)));
  return ((byte(a) << 24) | (byte(r) << 16) | (byte(g) << 8) | byte(b)) >>> 0;
}

/** Linear blend of two packed colours in 0..1 channel space. */
export function lerpColor(from: number, to: number, t: number): number {
  if (t <= 0) return from;
  if (t >= 1) return to;
  const a = unpackColor(from);
  const b = unpackColor(to);
  return packColor(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t,
    a.a + (b.a - a.a) * t,
  );
}
