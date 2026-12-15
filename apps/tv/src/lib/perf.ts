/**
 * The "perf" step of a report build (see src/perf.ts): which effects are turned off, and how the
 * runs are summed up (pure).
 *
 * The same scenarios are played with each variant, so the cost of an effect on the TV is the
 * difference between the frame rates with and without it.
 */

import { type FrameSummary, summarize, summarizeFrames } from './stats.ts';

export type PerfScenario = 'row' | 'launchpad' | 'menus';

export const PERF_SCENARIOS: readonly PerfScenario[] = ['row', 'launchpad', 'menus'];

export type PerfVariant = 'normal' | 'noBlur' | 'noShadow' | 'bare';

/** The blurs left: the top bar's buttons, the menus' panels, the toast. */
const NO_BLUR = '*, *::before, *::after { backdrop-filter: none !important; }';
/** Every shadow: the tiles', the menus' panels', the focused buttons'. */
const NO_SHADOW =
  '*, *::before, *::after { filter: none !important; box-shadow: none !important; }';

/** The style added for each variant: one suspect taken away at a time, then both. */
export const PERF_VARIANTS: Readonly<Record<PerfVariant, string>> = {
  normal: '',
  noBlur: NO_BLUR,
  noShadow: NO_SHADOW,
  bare: `${NO_BLUR}\n${NO_SHADOW}`,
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

/** The intro of Calm TV, played again by reloading the page with each of these styles. */
export type BootVariant =
  | 'normal'
  | 'landAsOne'
  | 'noLandRise'
  | 'noSkyFade'
  | 'noHeroFade'
  | 'bare';

const NO_LAND_RISE = '.boot #land .scene > * { animation: none !important; }';
const NO_SKY_FADE =
  '.boot #sky, .boot #glow, .boot #sun, .boot #moon { animation: none !important; }';
const NO_HERO_FADE = '.boot .hero { animation: none !important; }';

/** The styles of each intro variant; the tiles and the top bar always play, as the boot waits for them. */
export const BOOT_VARIANTS: Readonly<Record<BootVariant, string>> = {
  normal: '',
  // The landscape rises as one layer, which the TV can move without painting it again.
  landAsOne: `${NO_LAND_RISE}\n.boot #land { --rise: 40px; animation: rise 1.2s var(--ease) 0.1s both !important; }`,
  noLandRise: NO_LAND_RISE,
  noSkyFade: NO_SKY_FADE,
  noHeroFade: NO_HERO_FADE,
  bare: [NO_LAND_RISE, NO_SKY_FADE, NO_HERO_FADE].join('\n'),
};

/** Each intro variant is played this many times, interleaved. */
export const BOOT_REPEATS = 2;

export const bootPlan = (repeats: number = BOOT_REPEATS): BootVariant[] =>
  Array.from({ length: repeats }, () => Object.keys(BOOT_VARIANTS) as BootVariant[]).flat();

export interface BootRun {
  variant: BootVariant;
  /** Frames sampled from the script to a second after the boot, and the share dropped. */
  frames: number;
  dropped: number;
  /** Milliseconds from the page's start to the end of the boot. */
  readyMs: number | null;
}

/** The runs of each variant put together: dropped frames weighted by the frames of each run. */
export function summarizeBoot(
  runs: readonly BootRun[],
): Partial<Record<BootVariant, { runs: number; dropped: number; readyMs: number | null }>> {
  const result: Partial<
    Record<BootVariant, { runs: number; dropped: number; readyMs: number | null }>
  > = {};

  for (const variant of Object.keys(BOOT_VARIANTS) as BootVariant[]) {
    const own = runs.filter((run) => run.variant === variant);
    const frames = own.reduce((sum, run) => sum + run.frames, 0);

    if (own.length === 0) {
      continue;
    }
    const ready = own.map((run) => run.readyMs).filter((ms) => ms !== null);

    result[variant] = {
      runs: own.length,
      dropped:
        frames > 0
          ? Math.round(
              (own.reduce((sum, run) => sum + run.dropped * run.frames, 0) / frames) * 1000,
            ) / 1000
          : 0,
      readyMs:
        ready.length > 0 ? Math.round(ready.reduce((sum, ms) => sum + ms, 0) / ready.length) : null,
    };
  }

  return result;
}
