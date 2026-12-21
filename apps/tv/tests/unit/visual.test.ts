import { describe, expect, it } from 'vitest';

import { bareVersion, containerScript, playwrightImage } from '../../scripts/visual.ts';

describe('screenshot comparisons in Docker', () => {
  it('uses the image of the Playwright version Calm TV uses', () => {
    expect(playwrightImage(bareVersion('1.66.0'))).toBe(
      'mcr.microsoft.com/playwright:v1.66.0-noble',
    );
    expect(bareVersion('^1.66.0')).toBe('1.66.0');
    expect(bareVersion('pnpm@12.29.0')).toBe('12.29.0');
  });

  it('takes the references from the base, then compares the working tree with them', () => {
    const script = containerScript('12.29.0');
    const update = script.indexOf('pnpm test:visual:update');
    const copy = script.indexOf('cp -r /visual/base/apps/tv/tests/visual/__screenshots__');
    const compare = script.lastIndexOf('pnpm test:visual');

    expect(script).toContain('npm install --global pnpm@12.29.0');
    expect(script.startsWith('set -e')).toBe(true);
    expect(update).toBeGreaterThan(script.indexOf('cd /visual/base'));
    expect(copy).toBeGreaterThan(update);
    expect(compare).toBeGreaterThan(script.indexOf('cd /visual/head'));
    expect(script.endsWith('pnpm test:visual')).toBe(true);
  });
});
