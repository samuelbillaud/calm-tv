/**
 * The "perf" step of a report build (see src/perf.ts): which effects are turned off, and how the
 * runs are summed up (pure).
 *
 * The same scenarios are played with each variant, so the cost of an effect on the TV is the
 * difference between the frame rates with and without it.
 */

import { type FrameSummary, summarize, summarizeFrames } from './stats.ts';

export type PerfScenario = 'row' | 'launchpad';

export const PERF_SCENARIOS: readonly PerfScenario[] = ['row', 'launchpad'];

export type PerfVariant = 'normal' | 'noLaunchpadBlur' | 'noBlur' | 'noShadow' | 'noBlurNoShadow';

const NO_BLUR = '*, *::before, *::after { backdrop-filter: none !important; }';
const NO_LAUNCHPAD_BLUR = '#launchpad { backdrop-filter: none !important; }';
const NO_SHADOW = '.tile { filter: none !important; }';

/** The style added for each variant: what it turns off, and nothing else. */
export const PERF_VARIANTS: Readonly<Record<PerfVariant, string>> = {
  normal: '',
  noLaunchpadBlur: NO_LAUNCHPAD_BLUR,
  noBlur: NO_BLUR,
  noShadow: NO_SHADOW,
  noBlurNoShadow: `${NO_BLUR}\n${NO_SHADOW}`,
};

/** Each variant is played this many times, interleaved, so a slow moment of the TV is spread. */
export const PERF_REPEATS = 2;

export interface PerfRun {
  variant: PerfVariant;
  scenario: PerfScenario;
  /** Intervals between frames while the scenario played, in ms (pauses left out). */
  intervals: readonly number[];
}

export interface PerfResult {
  frames: FrameSummary | null;
  /** 95th percentile of the frame intervals, in ms: the slow frames people notice. */
  p95Ms: number | null;
}

/** The order in which the runs are played: every variant once, then again. */
export function perfPlan(
  repeats: number = PERF_REPEATS,
): { variant: PerfVariant; scenario: PerfScenario }[] {
  const variants = Object.keys(PERF_VARIANTS) as PerfVariant[];
  const plan: { variant: PerfVariant; scenario: PerfScenario }[] = [];

  for (let repeat = 0; repeat < repeats; repeat++) {
    for (const variant of variants) {
      for (const scenario of PERF_SCENARIOS) {
        plan.push({ variant, scenario });
      }
    }
  }

  return plan;
}

/** The runs of each variant and scenario put together, rounded for reading. */
export function summarizePerf(
  runs: readonly PerfRun[],
): Partial<Record<PerfVariant, Partial<Record<PerfScenario, PerfResult>>>> {
  const result: Partial<Record<PerfVariant, Partial<Record<PerfScenario, PerfResult>>>> = {};

  for (const run of runs) {
    const byScenario = result[run.variant] ?? {};

    result[run.variant] = byScenario;
    if (byScenario[run.scenario]) {
      continue;
    }
    const intervals = runs
      .filter((other) => other.variant === run.variant && other.scenario === run.scenario)
      .flatMap((other) => other.intervals);
    const frames = summarizeFrames(intervals);
    const p95 = summarize(intervals)?.p95;

    byScenario[run.scenario] = {
      frames: frames && {
        frames: frames.frames,
        fps: Math.round(frames.fps * 10) / 10,
        dropped: Math.round(frames.dropped * 1000) / 1000,
      },
      p95Ms: p95 === undefined ? null : Math.round(p95 * 10) / 10,
    };
  }

  return result;
}
