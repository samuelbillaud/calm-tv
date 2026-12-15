/**
 * Projection of the sky onto the screen, and the "arc avoids the clock" rule.
 *
 * Horizontal position follows the azimuth (east on the left, west on the right).
 * Vertical position follows the altitude. When a body's path would cross the clock or the date,
 * only the HEIGHT of that day's arc is adjusted — once per day — so that the part of the path
 * level with the text passes either above the clock (high body) or below the date (low body).
 * Timing, direction and the shape of the arc stay real, and the body never jumps during the day.
 */

import type { Horizontal } from './astronomy.ts';

export const HORIZON_Y = 650;
export const SKY_HEIGHT = 560;
/** Altitude shown at the top of the sky when the exact height is on. */
export const EXACT_TOP_ALTITUDE = 70;

export interface Box {
  l: number;
  r: number;
  t: number;
  b: number;
}

/** Screen x (px, 1920-wide stage) of an azimuth in degrees (0 = south). */
export const azimuthToX = (az: number): number => 960 + (az / 135) * 860;

export interface AltitudeMapOptions {
  /** Samples of the body's path over the day. */
  path: readonly Horizontal[];
  /** Body radius in px. */
  radius: number;
  /** `true` = fixed scale; `false` = the day's peak reaches the top of the sky. */
  exactHeight: boolean;
  /** Area to avoid (clock and date), or `null`. */
  textBox: Box | null;
}

/** Builds the altitude → screen y function for one body on one day. */
export function altitudeMap({
  path,
  radius,
  exactHeight,
  textBox,
}: AltitudeMapOptions): (alt: number) => number {
  const peak = Math.max(5, ...path.map((p) => p.alt));
  const scale = SKY_HEIGHT / (exactHeight ? EXACT_TOP_ALTITUDE : peak);
  const natural = (alt: number): number => HORIZON_Y - alt * scale;

  if (!textBox) {
    return natural;
  }

  const pad = 22;
  const left = textBox.l - pad - radius;
  const right = textBox.r + pad + radius;
  const top = textBox.t - pad - radius;
  const bottom = textBox.b + pad + radius;

  // Altitudes of the part of the path that is level with the text.
  let minIn = Infinity;
  let maxIn = -Infinity;

  for (const p of path) {
    if (p.alt <= 0) {
      continue;
    }
    const x = azimuthToX(p.az);

    if (x < left || x > right) {
      continue;
    }
    minIn = Math.min(minIn, p.alt);
    maxIn = Math.max(maxIn, p.alt);
  }
  // Never passes behind the text.
  if (maxIn < 0) {
    return natural;
  }
  // Already clear.
  if (natural(minIn) <= top || natural(maxIn) >= bottom) {
    return natural;
  }

  const peakY = natural(peak);

  if (peakY < (top + bottom) / 2 && top > radius + 20) {
    // High body: the arc goes over the clock. Piecewise-linear, monotonic, continuous.
    const summitY = Math.max(radius + 20, Math.min(peakY, top - 8));

    return (alt) =>
      alt <= minIn
        ? HORIZON_Y - (alt / minIn) * (HORIZON_Y - top)
        : top - ((alt - minIn) / Math.max(1e-3, peak - minIn)) * (top - summitY);
  }
  // Low body: the whole arc is flattened to pass below the date.
  const lowScale = (HORIZON_Y - bottom) / maxIn;

  return (alt) => HORIZON_Y - alt * lowScale;
}
