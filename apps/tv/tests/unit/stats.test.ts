import { describe, expect, it } from 'vitest';

import {
  FRAME_MS,
  percentile,
  pushCapped,
  summarize,
  summarizeFrames,
} from '../../src/lib/stats.ts';

describe('percentile', () => {
  it('takes the nearest rank', () => {
    const sorted = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

    expect(percentile(sorted, 0.5)).toBe(5);
    expect(percentile(sorted, 0.95)).toBe(10);
    expect(percentile(sorted, 0)).toBe(1);
    expect(percentile([], 0.5)).toBeNaN();
  });
});

describe('summarize', () => {
  it('summarises samples in any order', () => {
    expect(summarize([30, 10, 20])).toEqual({ count: 3, median: 20, p95: 30, max: 30 });
  });

  it('does not reorder the samples it is given', () => {
    const samples = [3, 1, 2];

    summarize(samples);
    expect(samples).toEqual([3, 1, 2]);
  });

  it('has nothing to say without samples', () => {
    expect(summarize([])).toBeNull();
  });
});

describe('summarizeFrames', () => {
  it('reads a smooth animation as 60 fps with nothing dropped', () => {
    const frames = summarizeFrames(Array.from({ length: 60 }, () => FRAME_MS));

    expect(frames?.fps).toBeCloseTo(60);
    expect(frames?.dropped).toBe(0);
  });

  it('counts the frames hidden in a long interval', () => {
    // 8 good frames, then one interval worth 3 frames: 2 of 11 frames missed.
    const frames = summarizeFrames([...Array.from({ length: 8 }, () => FRAME_MS), 3 * FRAME_MS]);

    expect(frames?.dropped).toBeCloseTo(2 / 11);
    expect(frames?.fps).toBeCloseTo(60);
  });

  it('has nothing to say without frames', () => {
    expect(summarizeFrames([])).toBeNull();
  });
});

describe('pushCapped', () => {
  it('keeps the newest values', () => {
    const list = [1, 2, 3];

    pushCapped(list, 4, 3);
    expect(list).toEqual([2, 3, 4]);
  });
});
