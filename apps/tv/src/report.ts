/**
 * Report builds only (`pnpm tv:report`): sends what the TV tells about itself to this computer, one
 * step at a time, then the measures regularly, so they include the moments spent using Calm TV.
 * Normal builds never contain this code: `VITE_REPORT_URL` is not set for them.
 */

import type { Metrics } from './metrics.ts';
import type { Platform } from './platform/index.ts';

import { bootPerfRunning, recordBootRun, startBootPerf } from './boot-perf.ts';
import { WATCHER_LOG_PORT } from './lib/home-watcher.ts';
import { runPerf } from './perf.ts';
import { REPORT_STEPS, tvReportStep } from './platform/index.ts';
import { renderReport } from './render-probe.ts';

// After the render probe's watch (6 s): it covers the whole intro, undisturbed.
const FIRST_AFTER_MS = 6500;
const MEASURES_EVERY_MS = 20_000;

export function startReports(url: string, platform: Platform, metrics: Metrics): void {
  // A plain-text body is a "simple" request: no preflight, which the TV's web runtime may refuse.
  const post = (step: string, data: unknown) =>
    fetch(url, { method: 'POST', body: JSON.stringify({ step, data }) }).catch(() => {});
  const measures = () =>
    post('measures', {
      version: __APP_VERSION__,
      system: platform.systemInfo(),
      metrics: metrics.snapshot(),
      userAgent: navigator.userAgent,
      sentAt: new Date().toISOString(),
    });

  // The Home watcher's log, line by line, when it is installed (`--home-watcher`).
  try {
    tizen?.messageport?.requestLocalMessagePort(WATCHER_LOG_PORT).addMessagePortListener((data) => {
      void post('watcher', data.find((pair) => pair.key === 'log')?.value ?? data);
    });
  } catch {
    // Not on a TV, or no message ports: no log.
  }

  // A trial of the watcher by hand: its log only, no measure, no reload.
  if (import.meta.env.VITE_REPORT_ONLY === 'watch') {
    return;
  }
  // One of the intro's runs: only its measure, then the page reloads for the next one.
  if (bootPerfRunning()) {
    void recordBootRun(metrics).then((summary) => summary && post('bootPerf', summary));

    return;
  }
  if (import.meta.env.VITE_REPORT_ONLY === 'boot') {
    setTimeout(() => {
      void post('render', renderReport(metrics.snapshot().boot)).then(startBootPerf);
    }, FIRST_AFTER_MS);

    return;
  }
  setTimeout(async () => {
    await measures();
    // First: the probe watched the intro, from the start of the script.
    await post('render', renderReport(metrics.snapshot().boot));
    for (const step of REPORT_STEPS) {
      // One step after the other on purpose: the first step missing is the one that never ended.
      // eslint-disable-next-line no-await-in-loop
      await post(step, await tvReportStep(step)?.catch((error: unknown) => String(error)));
    }
    // The whole list as Calm TV reads it, sorted and with its icons: the platform's own cost.
    await post('listApps', await timeListApps(platform));
    // Last, as it presses keys: the scenarios replayed with and without the costly effects.
    await post('perf', await runPerf().catch((error: unknown) => String(error)));
    // Then the intro, played again with each variant: the page reloads for each run.
    startBootPerf();
    setInterval(() => {
      if (document.visibilityState === 'visible') {
        void measures();
      }
    }, MEASURES_EVERY_MS);
  }, FIRST_AFTER_MS);
}

async function timeListApps(platform: Platform) {
  const runs: number[] = [];

  for (let run = 0; run < 3; run++) {
    const start = performance.now();

    // eslint-disable-next-line no-await-in-loop
    await platform.listApps().catch(() => []);
    runs.push(Math.round(performance.now() - start));
  }

  return { ms: runs };
}
