import { describe, expect, it } from 'vitest';

import { dailyPath, moonIllumination, moonPosition, sunPosition } from '../../src/sky/astronomy.ts';

const PARIS = { lat: 48.8566, lng: 2.3522 };
const at = (iso: string) => Date.parse(iso);

describe('sunPosition', () => {
  it('reaches about 64.6° at noon on the summer solstice in Paris', () => {
    expect(sunPosition(at('2026-06-21T12:00:00Z'), PARIS).alt).toBeCloseTo(64.6, 0);
  });

  it('reaches about 17.7° at noon on the winter solstice in Paris', () => {
    expect(sunPosition(at('2026-12-21T12:00:00Z'), PARIS).alt).toBeCloseTo(17.7, 0);
  });

  it('is due south around solar noon', () => {
    expect(Math.abs(sunPosition(at('2026-12-21T12:00:00Z'), PARIS).az)).toBeLessThan(5);
  });

  it('rises in the east at the equinox', () => {
    const sunrise = sunPosition(at('2026-03-20T05:50:00Z'), PARIS);

    expect(Math.abs(sunrise.alt)).toBeLessThan(3);
    expect(sunrise.az).toBeCloseTo(-90, -1);
  });
});

describe('moonPosition', () => {
  it('is full on 3 January 2026', () => {
    const { phase } = moonPosition(at('2026-01-03T10:03:00Z'), PARIS);

    expect(phase).toBeCloseTo(0.5, 1);
    expect(moonIllumination(phase)).toBeGreaterThan(0.98);
  });

  it('is new on 18 January 2026', () => {
    const { phase } = moonPosition(at('2026-01-18T19:52:00Z'), PARIS);

    expect(moonIllumination(phase)).toBeLessThan(0.02);
  });

  it('is in its last quarter on 10 January 2026', () => {
    expect(moonPosition(at('2026-01-10T15:48:00Z'), PARIS).phase).toBeCloseTo(0.75, 1);
  });
});

describe('dailyPath', () => {
  it('samples a whole local day, every 5 minutes by default', () => {
    const path = dailyPath((t) => sunPosition(t, PARIS), at('2026-06-21T12:00:00Z'));

    expect(path).toHaveLength(24 * 12 + 1);
    expect(Math.max(...path.map((p) => p.alt))).toBeCloseTo(64.7, 0);
  });
});
