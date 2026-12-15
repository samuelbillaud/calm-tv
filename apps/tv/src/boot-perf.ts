/**
 * Report builds only (`pnpm tv:report`): plays Calm TV's intro again with each variant of
 * src/lib/perf.ts, by reloading the page, and measures its frames. The plan and the runs so far
 * are kept in `sessionStorage` from one load to the next.
 */

import type { Metrics } from './metrics.ts';

import {
  type BootRun,
  type BootVariant,
  BOOT_VARIANTS,
  bootPlan,
  summarizeBoot,
} from './lib/perf.ts';
import { SAMPLE_AFTER_MS } from './metrics.ts';

const KEY = 'calm-tv:boot-perf';

interface BootPerfState {
  plan: BootVariant[];
  index: number;
  runs: BootRun[];
}

function load(): BootPerfState | null {
  try {
    const state = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as BootPerfState | null;

    return state && Array.isArray(state.plan) ? state : null;
  } catch {
    return null;
  }
}

const save = (state: BootPerfState) => sessionStorage.setItem(KEY, JSON.stringify(state));

/** Whether this load is one of the intro's runs. */
export const bootPerfRunning = (): boolean => load() !== null;

/** Adds this run's style, as early as possible: called before Calm TV starts. */
export function applyBootVariant(): void {
  const state = load();
  const variant = state?.plan[state.index];

  if (variant && BOOT_VARIANTS[variant]) {
    const style = document.createElement('style');

    style.textContent = BOOT_VARIANTS[variant];
    document.head.appendChild(style);
  }
}

/** Starts the runs: the page reloads at once. */
export function startBootPerf(): void {
  save({ plan: bootPlan(), index: 0, runs: [] });
  window.location.reload();
}

/**
 * Records this run once the boot's frames are sampled, then reloads for the next one, or, after
 * the last one, gives the summary to send.
 */
export async function recordBootRun(metrics: Metrics): Promise<unknown> {
  const state = load();
  const variant = state?.plan[state.index];

  if (!state || !variant) {
    return null;
  }
  await new Promise((resolve) => setTimeout(resolve, SAMPLE_AFTER_MS + 300));
  const { frames, boot } = metrics.snapshot();

  state.runs.push({
    variant,
    frames: frames?.frames ?? 0,
    dropped: frames?.dropped ?? 0,
    readyMs: boot.ready ?? null,
  });
  state.index += 1;
  if (state.index < state.plan.length) {
    save(state);
    window.location.reload();

    // The page is going away.
    return new Promise(() => {});
  }
  sessionStorage.removeItem(KEY);

  return { results: summarizeBoot(state.runs), runs: state.runs };
}
