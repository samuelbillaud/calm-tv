import { describe, expect, it } from 'vitest';

import { indexedPng, palette } from '../../scripts/png.ts';

/** Pixels (RGBA) from a list of colours. */
const pixels = (...colors: number[][]) => Uint8Array.from(colors.flat());

describe('palette', () => {
  it('keeps every colour when there are few enough', () => {
    const colors = palette(pixels([255, 0, 0, 255], [0, 0, 255, 255], [255, 0, 0, 255]), 4);

    expect(colors).toHaveLength(2);
    expect(colors).toContainEqual([255, 0, 0, 255]);
    expect(colors).toContainEqual([0, 0, 255, 255]);
  });

  it('merges the closest colours when there are too many', () => {
    const colors = palette(pixels([0, 0, 0, 255], [2, 2, 2, 255], [250, 250, 250, 255]), 2);

    expect(colors).toHaveLength(2);
    expect(colors).toContainEqual([1, 1, 1, 255]);
    expect(colors).toContainEqual([250, 250, 250, 255]);
  });
});

describe('indexedPng', () => {
  const png = indexedPng(2, 1, pixels([255, 0, 0, 255], [0, 0, 0, 0]));

  it('writes a PNG with a palette', () => {
    expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(png.toString('ascii', 12, 16)).toBe('IHDR');
    expect(png.readUInt32BE(16)).toBe(2); // width
    expect(png[25]).toBe(3); // colour type: palette
    expect(png.includes('PLTE')).toBe(true);
  });

  it('keeps transparency', () => {
    expect(png.includes('tRNS')).toBe(true);
    expect(indexedPng(1, 1, pixels([9, 9, 9, 255])).includes('tRNS')).toBe(false);
  });
});
