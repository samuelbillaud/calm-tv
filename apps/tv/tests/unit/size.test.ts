import { describe, expect, it } from 'vitest';

import { counts } from '../../scripts/size.ts';

describe('the weight of the app', () => {
  it('counts the files of the build, not your own icons nor a built package', () => {
    expect(counts('assets/index.js')).toBe(true);
    expect(counts('index.html')).toBe(true);
    expect(counts('app-icons/org.tizen.netflix-app.png')).toBe(false);
    expect(counts('calm-tv-0.1.0.wgt')).toBe(false);
  });
});
