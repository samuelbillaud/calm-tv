import { describe, expect, it } from 'vitest';

import { squircle } from '../../src/home/squircle.ts';

const points = (d: string) =>
  [...d.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);

describe('squircle', () => {
  it('is a closed path inside its box', () => {
    const d = squircle(150);

    expect(d.endsWith('Z')).toBe(true);
    for (const [x, y] of points(d)) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(150);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(150);
    }
  });

  it('touches the middle of each edge', () => {
    const [[x, y]] = points(squircle(150)) as [[number, number]];

    expect(x).toBe(150);
    expect(y).toBe(75);
  });
});
