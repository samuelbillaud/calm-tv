/**
 * Small statistics for the performance measures (pure).
 */

export interface Summary {
  count: number;
  median: number;
  /** 95th percentile: the slow cases, without the single worst outlier. */
  p95: number;
  max: number;
}

export interface FrameSummary {
  frames: number;
  /** Frames per second, from the median interval. */
  fps: number;
  /** Share of the frames that should have been shown but were not, 0 → 1. */
  dropped: number;
}

/** A 60 Hz frame. */
export const FRAME_MS = 1000 / 60;

/** Nearest-rank percentile of sorted values, `p` from 0 to 1. */
export function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) {
    return Number.NaN;
  }
  const rank = Math.min(sorted.length, Math.max(1, Math.ceil(p * sorted.length)));

  return sorted[rank - 1] ?? Number.NaN;
}

export function summarize(samples: readonly number[]): Summary | null {
  if (samples.length === 0) {
    return null;
  }
  const sorted = [...samples];

  sorted.sort((a, b) => a - b);

  return {
    count: sorted.length,
    median: percentile(sorted, 0.5),
    p95: percentile(sorted, 0.95),
    max: sorted[sorted.length - 1] ?? Number.NaN,
  };
}

/**
 * Frame rate and dropped frames from the intervals between consecutive frames.
 * An interval of 3 frames (50 ms at 60 Hz) means 2 frames were dropped.
 */
export function summarizeFrames(
  intervals: readonly number[],
  budget: number = FRAME_MS,
): FrameSummary | null {
  const median = summarize(intervals)?.median;

  if (median === undefined) {
    return null;
  }
  let expected = 0;
  let missed = 0;

  for (const interval of intervals) {
    const slots = Math.max(1, Math.round(interval / budget));

    expected += slots;
    missed += slots - 1;
  }

  return {
    frames: intervals.length,
    fps: median > 0 ? 1000 / median : 0,
    dropped: expected > 0 ? missed / expected : 0,
  };
}

/** Appends a value and drops the oldest ones beyond `max`. */
export function pushCapped<T>(list: T[], value: T, max: number): void {
  list.push(value);
  if (list.length > max) {
    list.splice(0, list.length - max);
  }
}
