/**
 * Indexed PNG: an image reduced to a palette of at most 256 colours, as a PNG file. The app's icons are
 * flat shapes and soft gradients: in a palette, they weigh a third of a full-colour PNG and look the
 * same. Pure functions, with Node's own zlib: no dependency.
 */

import { crc32, deflateSync } from 'node:zlib';

/** An RGBA colour, each channel from 0 to 255. */
export type Rgba = readonly [number, number, number, number];

interface Box {
  colors: { color: Rgba; count: number }[];
}

const CHANNELS = [0, 1, 2, 3] as const;

type Channel = (typeof CHANNELS)[number];

/** The channel along which the colours of a box spread the most, and by how much. */
function widest(box: Box): { channel: Channel; range: number } {
  let best: { channel: Channel; range: number } = { channel: 0, range: -1 };

  for (const channel of CHANNELS) {
    const values = box.colors.map(({ color }) => color[channel]);
    const range = Math.max(...values) - Math.min(...values);

    if (range > best.range) {
      best = { channel, range };
    }
  }

  return best;
}

/** The average colour of a box, each colour weighed by how many pixels have it. */
function average(box: Box): Rgba {
  const total = box.colors.reduce((sum, { count }) => sum + count, 0);
  const mean = (channel: Channel) =>
    Math.round(
      box.colors.reduce((sum, { color, count }) => sum + color[channel] * count, 0) / total,
    );

  return [mean(0), mean(1), mean(2), mean(3)];
}

/**
 * A palette of at most `maxColors` for these pixels (median cut): the box of colours that spreads the
 * most, weighed by its pixels, is cut in two at its median, until there are enough boxes.
 */
export function palette(pixels: Uint8Array, maxColors: number): Rgba[] {
  const counts = new Map<number, number>();

  for (let i = 0; i < pixels.length; i += 4) {
    const key = ((pixels[i] ?? 0) << 24) | ((pixels[i + 1] ?? 0) << 16);
    const full = (key | ((pixels[i + 2] ?? 0) << 8) | (pixels[i + 3] ?? 0)) >>> 0;

    counts.set(full, (counts.get(full) ?? 0) + 1);
  }
  const colors = [...counts].map(([key, count]) => ({
    color: [key >>> 24, (key >>> 16) & 255, (key >>> 8) & 255, key & 255] as Rgba,
    count,
  }));
  const boxes: Box[] = [{ colors }];

  while (boxes.length < maxColors) {
    const weight = (box: Box) =>
      widest(box).range * box.colors.reduce((sum, { count }) => sum + count, 0);
    const box = boxes
      .filter((candidate) => candidate.colors.length > 1)
      .reduce<Box | null>(
        (best, candidate) => (!best || weight(candidate) > weight(best) ? candidate : best),
        null,
      );

    if (!box) {
      break;
    }
    const { channel } = widest(box);
    // A sorted copy (toSorted is ES2023, past the ES2022 that the TV's tsconfig, shared, allows).
    // eslint-disable-next-line unicorn/no-array-sort
    const sorted = [...box.colors].sort((a, b) => a.color[channel] - b.color[channel]);
    const half = sorted.reduce((sum, { count }) => sum + count, 0) / 2;
    let seen = 0;
    let cut = 1;

    for (; cut < sorted.length - 1; cut++) {
      seen += sorted[cut - 1]?.count ?? 0;
      if (seen >= half) {
        break;
      }
    }
    boxes.splice(
      boxes.indexOf(box),
      1,
      { colors: sorted.slice(0, cut) },
      { colors: sorted.slice(cut) },
    );
  }

  return boxes.map(average);
}

/** The index of the palette colour nearest to `color`. */
function nearest(colors: readonly Rgba[], color: Rgba): number {
  let best = 0;
  let bestDistance = Infinity;

  colors.forEach((candidate, index) => {
    const distance = CHANNELS.reduce<number>((sum, c) => sum + (candidate[c] - color[c]) ** 2, 0);

    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });

  return best;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const length = Buffer.alloc(4);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);

  length.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(body));

  return Buffer.concat([length, body, crc]);
}

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

/** `pixels` (RGBA, row by row) as an indexed PNG of at most `maxColors` colours. */
export function indexedPng(
  width: number,
  height: number,
  pixels: Uint8Array,
  maxColors = 256,
): Buffer {
  const colors = palette(pixels, maxColors);
  const indexOf = new Map<number, number>();
  // Each row starts with its filter type: 0, none, the best for a palette image.
  const rows = Buffer.alloc((width + 1) * height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const color: Rgba = [
        pixels[i] ?? 0,
        pixels[i + 1] ?? 0,
        pixels[i + 2] ?? 0,
        pixels[i + 3] ?? 0,
      ];
      const key = ((color[0] << 24) | (color[1] << 16) | (color[2] << 8) | color[3]) >>> 0;
      let index = indexOf.get(key);

      if (index === undefined) {
        index = nearest(colors, color);
        indexOf.set(key, index);
      }
      rows[y * (width + 1) + 1 + x] = index;
    }
  }
  const header = Buffer.alloc(13);

  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 3, 0, 0, 0], 8); // 8 bits per index, colour type 3 (palette)
  const transparent = colors.some((color) => color[3] < 255);

  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    chunk('PLTE', Uint8Array.from(colors.flatMap(([r, g, b]) => [r, g, b]))),
    ...(transparent ? [chunk('tRNS', Uint8Array.from(colors.map((color) => color[3])))] : []),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', new Uint8Array()),
  ]);
}
