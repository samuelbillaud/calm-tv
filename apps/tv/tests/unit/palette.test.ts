import { describe, expect, it } from 'vitest';

import { type SceneColors, layerColor, mix, skyAt } from '../../src/sky/palette.ts';

describe('mix', () => {
  it('blends two colours', () => {
    expect(mix('#000000', '#ffffff', 0)).toBe('#000000');
    expect(mix('#000000', '#ffffff', 1)).toBe('#ffffff');
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
  });
});

describe('skyAt', () => {
  it('is full night below -12° and full day above 15°', () => {
    expect(skyAt(-30, true)).toEqual(skyAt(-12, false));
    expect(skyAt(-30, true).light).toBe(0);
    expect(skyAt(40, false).light).toBe(1);
    expect(skyAt(40, false).stars).toBe(0);
  });

  it('gets lighter as the sun rises', () => {
    let previous = -1;

    for (let alt = -14; alt <= 16; alt += 1) {
      const { light } = skyAt(alt, true);

      expect(light).toBeGreaterThanOrEqual(previous);
      previous = light;
    }
  });

  it('uses dawn colours in the morning and dusk colours in the evening', () => {
    expect(skyAt(1, true).sky[2]).not.toBe(skyAt(1, false).sky[2]);
  });
});

describe('layerColor', () => {
  const colors: SceneColors = {
    day: ['#ffffff', '#ffffff', '#ffffff', '#ffffff'],
    night: ['#000000', '#000000', '#000000', '#000000'],
  };

  it('tints far layers more than near ones', () => {
    const sky = skyAt(-30, true);
    const far = layerColor(colors, 0, sky);
    const near = layerColor(colors, 3, sky);

    expect(far).not.toBe(near);
  });
});
