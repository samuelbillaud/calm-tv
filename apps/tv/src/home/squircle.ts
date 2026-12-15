/**
 * iOS-style "continuous corners": a superellipse |x|ⁿ + |y|ⁿ = 1 with n ≈ 5,
 * which has no visible junction between the straight edges and the curves. Pure function.
 */
export function squircle(size: number, offset = 0, n = 5, steps = 96): string {
  const r = size / 2;
  const c = offset + r;
  let d = '';

  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * 2 * Math.PI;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x = c + r * Math.sign(cos) * Math.abs(cos) ** (2 / n);
    const y = c + r * Math.sign(sin) * Math.abs(sin) ** (2 / n);

    d += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`;
  }

  return `${d}Z`;
}

export const TILE_SIZE = 150;
export const TILE_PATH = squircle(TILE_SIZE);
/** Focus outline, just outside the tile. */
export const RING_PATH = squircle(TILE_SIZE + 2.4, 4.8);
