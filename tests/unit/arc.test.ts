import { describe, expect, it } from 'vitest';

import { type Box, altitudeMap, azimuthToX, HORIZON_Y, SKY_HEIGHT } from '../../src/sky/arc.ts';
import { dailyPath, sunPosition } from '../../src/sky/astronomy.ts';

const PARIS = { lat: 48.8566, lng: 2.3522 };
/** Clock and date, as laid out on the home screen. */
const TEXT: Box = { l: 680, r: 1240, t: 200, b: 460 };
const RADIUS = 65;

const overlaps = (x: number, y: number, box: Box) =>
  x + RADIUS > box.l && x - RADIUS < box.r && y + RADIUS > box.t && y - RADIUS < box.b;

describe('azimuthToX', () => {
  it('puts south in the middle, east on the left and west on the right', () => {
    expect(azimuthToX(0)).toBe(960);
    expect(azimuthToX(-90)).toBeLessThan(960);
    expect(azimuthToX(90)).toBeGreaterThan(960);
  });
});

describe('altitudeMap', () => {
  it('puts the horizon at HORIZON_Y and keeps a fixed scale with the exact height', () => {
    const map = altitudeMap({
      path: [{ alt: 30, az: 0 }],
      radius: RADIUS,
      exactHeight: true,
      textBox: null,
    });

    expect(map(0)).toBe(HORIZON_Y);
    expect(map(70)).toBeCloseTo(HORIZON_Y - SKY_HEIGHT);
  });

  it('stretches the arc so the day peak reaches the top when the exact height is off', () => {
    const map = altitudeMap({
      path: [{ alt: 20, az: 0 }],
      radius: RADIUS,
      exactHeight: false,
      textBox: null,
    });

    expect(map(20)).toBeCloseTo(HORIZON_Y - SKY_HEIGHT);
  });

  it('never lets the sun cross the clock, all year round', () => {
    const start = Date.parse('2026-01-01T00:00:00Z');
    let collisions = 0;

    for (let day = 0; day < 365; day += 3) {
      const t = start + day * 86_400_000;
      const sunAt = (time: number) => sunPosition(time, PARIS);

      for (const exactHeight of [true, false]) {
        const map = altitudeMap({
          path: dailyPath(sunAt, t),
          radius: RADIUS,
          exactHeight,
          textBox: TEXT,
        });

        for (const p of dailyPath(sunAt, t, 15)) {
          if (p.alt > 0 && overlaps(azimuthToX(p.az), map(p.alt), TEXT)) {
            collisions++;
          }
        }
      }
    }
    expect(collisions).toBe(0);
  });

  it('is monotonic: a higher body is never drawn lower', () => {
    const t = Date.parse('2026-06-21T00:00:00Z');
    const path = dailyPath((time) => sunPosition(time, PARIS), t);
    const map = altitudeMap({ path, radius: RADIUS, exactHeight: true, textBox: TEXT });

    for (let alt = 1; alt < 64; alt++) {
      expect(map(alt)).toBeLessThan(map(alt - 1));
    }
  });
});
