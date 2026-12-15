/**
 * Report builds only (`pnpm tv:report`): sends what the TV tells about itself to this computer,
 * shortly after the start, then regularly, so the measures include the moments spent using Calm TV.
 * Normal builds never contain this code: `VITE_REPORT_URL` is not set for them.
 */

import type { Metrics } from './metrics.ts';
import type { Platform } from './platform/index.ts';

import { tvReport } from './platform/index.ts';

const FIRST_AFTER_MS = 5000;
const EVERY_MS = 20_000;

export function startReports(url: string, platform: Platform, metrics: Metrics): void {
  const send = async () => {
    const tv = await tvReport()?.catch((error: unknown) => ({ error: String(error) }));

    if (!tv) {
      return;
    }
    const report = {
      ...tv,
      version: __APP_VERSION__,
      system: platform.systemInfo(),
      metrics: metrics.snapshot(),
      sentAt: new Date().toISOString(),
    };

    // A plain-text body is a "simple" request: no preflight, which the TV's web runtime may refuse.
    await fetch(url, { method: 'POST', body: JSON.stringify(report) }).catch(() => {});
  };

  setTimeout(() => {
    void send();
    setInterval(() => {
      if (document.visibilityState === 'visible') {
        void send();
      }
    }, EVERY_MS);
  }, FIRST_AFTER_MS);
}
