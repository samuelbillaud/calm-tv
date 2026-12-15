/**
 * Sky colours as a function of the sun's altitude, and how they tint the landscape. Pure functions.
 */

import { itemAt } from '../lib/assert.ts';

export type Hex = `#${string}`;

export interface Sky {
  /** Gradient colours: top, middle, horizon. */
  sky: readonly [Hex, Hex, Hex];
  /** Opacity of the stars (0 → 1). */
  stars: number;
  /** 0 = night → 1 = full daylight. Blends each landscape layer between its night and day colours. */
  light: number;
  /** How much the horizon colour bleeds into the landscape. */
  tint: number;
}

/** Day and night colours of the four layers of a landscape, from the farthest to the nearest. */
export interface SceneColors {
  day: readonly [Hex, Hex, Hex, Hex];
  night: readonly [Hex, Hex, Hex, Hex];
}

const NIGHT: Sky = { sky: ['#0e1233', '#2a2558', '#93607a'], stars: 1, light: 0, tint: 0.14 };
const TWILIGHT: Sky = {
  sky: ['#1b1f4e', '#4a3c74', '#d0806e'],
  stars: 0.6,
  light: 0.22,
  tint: 0.26,
};
const DUSK: Sky = { sky: ['#2a2c63', '#7a4f7e', '#f2995e'], stars: 0.15, light: 0.55, tint: 0.34 };
const DAWN: Sky = { sky: ['#34457f', '#a08ab4', '#ffc596'], stars: 0.15, light: 0.55, tint: 0.3 };
const DAY: Sky = { sky: ['#3f78bd', '#7fb0de', '#f0dcc0'], stars: 0, light: 1, tint: 0.06 };

const toRgb = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Linear blend between two #rrggbb colours (t = 0 → a, t = 1 → b). */
export function mix(a: string, b: string, t: number): Hex {
  const from = toRgb(a);
  const to = toRgb(b);

  return `#${from
    .map((v, i) =>
      Math.round(lerp(v, to[i] ?? v, t))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/**
 * Sky at a given sun altitude (degrees).
 * @param morning true before solar noon (dawn colours), false after (dusk colours)
 */
export function skyAt(sunAltitude: number, morning: boolean): Sky {
  const keys: [number, Sky][] = [
    [-12, NIGHT],
    [-6, TWILIGHT],
    [1, morning ? DAWN : DUSK],
    [15, DAY],
  ];

  if (sunAltitude <= -12) {
    return NIGHT;
  }
  if (sunAltitude >= 15) {
    return DAY;
  }
  let i = 0;

  while (sunAltitude > itemAt(keys, i + 1)[0]) {
    i++;
  }
  const [a0, from] = itemAt(keys, i);
  const [a1, to] = itemAt(keys, i + 1);
  const t = (sunAltitude - a0) / (a1 - a0);

  return {
    sky: [
      mix(from.sky[0], to.sky[0], t),
      mix(from.sky[1], to.sky[1], t),
      mix(from.sky[2], to.sky[2], t),
    ],
    stars: lerp(from.stars, to.stars, t),
    light: lerp(from.light, to.light, t),
    tint: lerp(from.tint, to.tint, t),
  };
}

/**
 * Colour of landscape layer `index` (0 = farthest) under a given sky: blend between the night and day
 * colours, then add the horizon tint, stronger on far layers (atmospheric perspective).
 */
export function layerColor(colors: SceneColors, index: 0 | 1 | 2 | 3, sky: Sky): Hex {
  const base = mix(colors.night[index], colors.day[index], sky.light);

  return mix(base, sky.sky[2], sky.tint * (1 - index * 0.22));
}
