import type { Platform } from './types.ts';

import { bootStep } from '../boot-steps.ts';
import { createDemoPlatform } from './demo.ts';
import { type ReportStep, collectStep } from './report.ts';
import { createTizenPlatform } from './tizen.ts';

/** The Tizen platform on a Samsung TV, the demo platform anywhere else. */
export async function detectPlatform(): Promise<Platform> {
  const api = tizenApi();

  if (!api) {
    return createDemoPlatform();
  }
  await loadSamsungProductApi();
  bootStep('webapis');

  return createTizenPlatform(api);
}

/**
 * Closes Calm TV: the TV goes back to what it showed before (Smart Hub, a source…).
 * Works without a `Platform`, so the safety net can use it when the platform itself failed.
 * Returns `false` outside a TV, or if Tizen refuses.
 */
export function exitApp(): boolean {
  const api = tizenApi();

  if (!api) {
    return false;
  }
  try {
    api.application.getCurrentApplication().exit();

    return true;
  } catch {
    return false;
  }
}

/**
 * One step of what the TV tells about itself through its public APIs (report builds only, see
 * scripts/report.ts). `null` outside a TV.
 */
export function tvReportStep(step: ReportStep): Promise<unknown> | null {
  const api = tizenApi();

  return api ? collectStep(api, step) : null;
}

export type * from './types.ts';

/** Whether the page runs in the Tizen web runtime. */
export function isTizen(): boolean {
  return tizenApi() !== null;
}

function tizenApi() {
  return typeof tizen === 'undefined' || !tizen ? null : tizen;
}

/**
 * Samsung Product API (network, product info). `$WEBAPIS` is resolved by the TV web runtime.
 * Loaded only on the TV, so the browser demo makes no failing request.
 */
function loadSamsungProductApi(): Promise<void> {
  return new Promise((resolve) => {
    const script = document.createElement('script');

    script.src = '$WEBAPIS/webapis/webapis.js';
    script.addEventListener('load', () => resolve());
    script.addEventListener('error', () => resolve()); // the app still works, with fewer details
    document.head.appendChild(script);
  });
}

export { REPORT_STEPS } from './report.ts';
