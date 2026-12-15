import { describe, expect, it } from 'vitest';

import { SCENE_IDS, SEASONAL_SCENES } from '../../src/scenes/catalog.ts';
import { isFestive, sceneOfDay } from '../../src/scenes/rotation.ts';

const DAY = 86_400_000;
const days = (from: string, count: number) =>
  Array.from({ length: count }, (_, i) => new Date(`${from}T12:00:00`).getTime() + i * DAY);

describe('isFestive', () => {
  it('covers 1 December to 6 January', () => {
    expect(isFestive(new Date('2026-11-30T12:00:00').getTime())).toBe(false);
    expect(isFestive(new Date('2026-12-01T12:00:00').getTime())).toBe(true);
    expect(isFestive(new Date('2027-01-06T12:00:00').getTime())).toBe(true);
    expect(isFestive(new Date('2027-01-07T12:00:00').getTime())).toBe(false);
  });
});

describe('sceneOfDay', () => {
  it('stays the same all day long', () => {
    const morning = new Date('2026-05-10T00:05:00').getTime();
    const evening = new Date('2026-05-10T23:55:00').getTime();

    expect(sceneOfDay(morning, SCENE_IDS, SEASONAL_SCENES)).toBe(
      sceneOfDay(evening, SCENE_IDS, SEASONAL_SCENES),
    );
  });

  it('never shows the same landscape two days in a row', () => {
    const scenes = days('2026-01-01', 730).map((t) => sceneOfDay(t, SCENE_IDS, SEASONAL_SCENES));
    const repeats = scenes.filter((scene, i) => i > 0 && scene === scenes[i - 1]);

    expect(repeats).toHaveLength(0);
  });

  it('shows every landscape about as often', () => {
    const counts = new Map<string, number>();

    for (const t of days('2026-02-01', 300)) {
      const scene = sceneOfDay(t, SCENE_IDS, SEASONAL_SCENES);

      counts.set(scene, (counts.get(scene) ?? 0) + 1);
    }
    for (const count of counts.values()) {
      expect(count).toBeGreaterThan(40);
    }
  });

  it('only shows seasonal landscapes during the festive season', () => {
    for (const t of days('2026-01-07', 320)) {
      expect(SEASONAL_SCENES).not.toContain(sceneOfDay(t, SCENE_IDS, SEASONAL_SCENES));
    }
    const december = days('2026-12-01', 37).map((t) => sceneOfDay(t, SCENE_IDS, SEASONAL_SCENES));

    expect(december).toContain('christmas');
  });
});
