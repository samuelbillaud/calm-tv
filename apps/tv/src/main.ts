import { startApp } from './app.ts';
import { applyBootVariant } from './boot-perf.ts';
import { installDevKeys } from './dev.ts';
import { createMetrics } from './metrics.ts';
import { detectPlatform, exitApp, isTizen } from './platform/index.ts';
import { startRenderProbe } from './render-probe.ts';
import { startReports } from './report.ts';
import { installSafetyNet } from './safety.ts';

import './styles/base.css';
import './styles/sky.css';
import './styles/home.css';
import './styles/overlays.css';
import './styles/motion.css';

// First of all: if anything below fails, the user gets a way out (see src/safety.ts).
const metrics = createMetrics();

metrics.mark('script');
const safety = installSafetyNet({
  reload: () => window.location.reload(),
  exit: isTizen() ? () => void exitApp() : undefined,
});

if (import.meta.env.VITE_REPORT_URL) {
  startRenderProbe();
  applyBootVariant();
}
const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

async function main() {
  const platform = await detectPlatform();

  metrics.mark('platform');
  const app = await startApp({
    platform,
    version: __APP_VERSION__,
    motion,
    metrics,
    errors: () => safety.errors,
  });

  metrics.mark('started');
  await app.ready;
  metrics.mark('ready');
  safety.booted();
  if (!platform.isTV) {
    installDevKeys(app);
  }
  if (import.meta.env.VITE_REPORT_URL && platform.isTV) {
    startReports(import.meta.env.VITE_REPORT_URL, platform, metrics);
  }
}

// No top-level await: the TV build is a classic script (see vite.config.ts).
main().catch((error: unknown) => safety.fail(error));
