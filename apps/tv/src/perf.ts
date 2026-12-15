/**
 * Report builds only (`pnpm tv:report`): plays scenarios on the TV by itself and measures the frame
 * rate, with and without the costly effects (backdrop-filter blurs, drop-shadows), so that a fix
 * is chosen from measures on the real engine (see src/lib/perf.ts).
 *
 * The scenarios press the same keys as the remote: moves along the home row, opening and closing
 * "Applications", and opening each menu of the top bar, moving down in it and closing it. OK is
 * only ever pressed on the "Applications" tile and on the top bar's buttons: never on an app, never
 * inside a menu, and left and right are never pressed in a menu (they change some settings).
 */

import {
  type PerfRun,
  type PerfScenario,
  type PerfVariant,
  PERF_VARIANTS,
  perfPlan,
  summarizePerf,
} from './lib/perf.ts';
import { PAUSE_MS } from './metrics.ts';

/** Time between two keys, about a person browsing the row. */
const KEY_EVERY_MS = 300;
/** Moves each way along the row. */
const ROW_MOVES = 6;
/** Times "Applications" is opened and closed per run. */
const LAUNCHPAD_CYCLES = 3;
/** Time for the transitions to end before a run is measured. */
const SETTLE_MS = 1000;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function press(key: string): void {
  for (const type of ['keydown', 'keyup']) {
    window.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
  }
}

const rowCells = () => [...document.querySelectorAll<HTMLElement>('#row .cell')];
const focusedIndex = () => rowCells().findIndex((cell) => cell.classList.contains('focused'));
const isLauncher = () => rowCells()[focusedIndex()]?.dataset.kind === 'launcher';
const launchpadOpen = () => document.querySelector('#launchpad.show') !== null;
const menuOpen = () => document.querySelector('[data-popover]') !== null;
const topButtons = () => [...document.querySelectorAll<HTMLElement>('.topbar .btn')];
const focusedTop = () => topButtons().findIndex((button) => button.classList.contains('focused'));

/** Back to the first tile of the home row, whatever was open. */
async function reset(): Promise<boolean> {
  for (
    let attempt = 0;
    attempt < 6 && (launchpadOpen() || menuOpen() || focusedIndex() < 0);
    attempt++
  ) {
    press('Escape');
    // eslint-disable-next-line no-await-in-loop
    await wait(KEY_EVERY_MS);
  }
  for (let moves = 0; moves < 40 && focusedIndex() > 0; moves++) {
    press('ArrowLeft');
    // eslint-disable-next-line no-await-in-loop
    await wait(50);
  }
  await wait(SETTLE_MS);

  return focusedIndex() === 0 && !launchpadOpen() && !menuOpen();
}

/** Frame intervals while `play` runs, pauses left out (as in src/metrics.ts). */
async function measure(play: () => Promise<void>): Promise<number[]> {
  const intervals: number[] = [];
  let previous: number | null = null;
  let running = true;
  const loop = (time: number) => {
    if (previous !== null && time - previous < PAUSE_MS) {
      intervals.push(time - previous);
    }
    previous = time;
    if (running) {
      requestAnimationFrame(loop);
    }
  };

  requestAnimationFrame(loop);
  await play();
  running = false;

  return intervals;
}

const scenarios: Record<PerfScenario, () => Promise<void>> = {
  async row() {
    for (const key of ['ArrowRight', 'ArrowLeft']) {
      for (let move = 0; move < ROW_MOVES; move++) {
        press(key);
        // eslint-disable-next-line no-await-in-loop
        await wait(KEY_EVERY_MS);
      }
    }
  },
  async launchpad() {
    for (let cycle = 0; cycle < LAUNCHPAD_CYCLES; cycle++) {
      // eslint-disable-next-line no-await-in-loop
      if (!(await focusLauncher())) {
        return;
      }
      press('Enter');
      // eslint-disable-next-line no-await-in-loop
      await wait(1200);
      press('Escape');
      // eslint-disable-next-line no-await-in-loop
      await wait(1000);
    }
  },
  async menus() {
    press('ArrowUp');
    await wait(KEY_EVERY_MS);
    for (let moves = 0; moves < 6 && focusedTop() > 0; moves++) {
      press('ArrowLeft');
      // eslint-disable-next-line no-await-in-loop
      await wait(KEY_EVERY_MS);
    }
    for (let menu = 0; menu < topButtons().length; menu++) {
      if (focusedTop() < 0) {
        return;
      }
      press('Enter');
      // eslint-disable-next-line no-await-in-loop
      await wait(900);
      for (const key of ['ArrowDown', 'ArrowDown']) {
        // Only while the menu is open: down from the top bar would go back to the row.
        if (menuOpen()) {
          press(key);
        }
        // eslint-disable-next-line no-await-in-loop
        await wait(KEY_EVERY_MS);
      }
      if (menuOpen()) {
        press('Escape');
      }
      // eslint-disable-next-line no-await-in-loop
      await wait(700);
      press('ArrowRight');
      // eslint-disable-next-line no-await-in-loop
      await wait(KEY_EVERY_MS);
    }
  },
};

/** Moves to the "Applications" tile, at the end of the row; false if it is not found. */
async function focusLauncher(): Promise<boolean> {
  for (let moves = 0; moves < 40 && !isLauncher(); moves++) {
    press('ArrowRight');
    // eslint-disable-next-line no-await-in-loop
    await wait(80);
  }
  await wait(400);

  return isLauncher();
}

/**
 * Plays one scenario with one variant's style, from the first tile of the row: the frame
 * intervals, or `null` if Calm TV could not be brought back to the row first.
 */
export async function playRun(
  style: HTMLStyleElement,
  variant: PerfVariant,
  scenario: PerfScenario,
): Promise<number[] | null> {
  style.textContent = PERF_VARIANTS[variant];

  return (await reset()) ? measure(scenarios[scenario]) : null;
}

export async function runPerf(): Promise<unknown> {
  const style = document.createElement('style');
  const runs: PerfRun[] = [];
  const skipped: string[] = [];
  const start = performance.now();

  document.head.appendChild(style);
  try {
    for (const { variant, scenario } of perfPlan()) {
      // Someone launched an app meanwhile: the measures would mean nothing.
      if (document.visibilityState !== 'visible') {
        return { error: 'Calm TV was hidden during the measures', runs: runs.length };
      }
      // eslint-disable-next-line no-await-in-loop
      const intervals = await playRun(style, variant, scenario);

      if (intervals) {
        runs.push({ variant, scenario, intervals });
      } else {
        skipped.push(`${variant}/${scenario}: could not go back to the row`);
      }
    }
  } finally {
    style.remove();
    await reset();
  }

  return {
    seconds: Math.round((performance.now() - start) / 1000),
    results: summarizePerf(runs),
    skipped,
  };
}
