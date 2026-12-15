/**
 * Visual regression tests. References are generated on Linux by CI (see
 * .github/workflows/screenshots.yml), so these tests only run on Linux.
 */

import { describe, expect, it } from 'vitest';
import { page, server } from 'vitest/browser';

import { SCENE_IDS } from '../../src/scenes/catalog.ts';
import { $, mount } from '../browser/mount.ts';

const MOMENTS = {
  day: '2026-06-21T10:00:00Z',
  dusk: '2026-06-21T19:40:00Z',
  night: '2026-01-03T22:00:00Z',
} as const;

describe.skipIf(server.platform !== 'linux')('screenshots', () => {
  for (const scene of SCENE_IDS) {
    for (const [moment, time] of Object.entries(MOMENTS)) {
      it(`${scene} at ${moment}`, async () => {
        await mount({ time, prefs: { scene } });
        await document.fonts.ready;
        await expect(page.elementLocator($('#tv'))).toMatchScreenshot(`${scene}-${moment}`);
      });
    }
  }
});
