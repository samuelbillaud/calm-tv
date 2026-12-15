import type { Platform } from './types.ts';

import { createDemoPlatform } from './demo.ts';
import { createTizenPlatform } from './tizen.ts';

/** The Tizen platform on a Samsung TV, the demo platform anywhere else. */
export async function detectPlatform(): Promise<Platform> {
  if (typeof tizen === 'undefined' || !tizen) {
    return createDemoPlatform();
  }
  await loadSamsungProductApi();

  return createTizenPlatform(tizen);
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

export type * from './types.ts';
