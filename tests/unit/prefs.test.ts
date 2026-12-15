import { describe, expect, it } from 'vitest';

import { DEFAULT_PREFS, parsePrefs } from '../../src/prefs.ts';

describe('parsePrefs', () => {
  it('returns the defaults for a missing or corrupted entry', () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('{not json')).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('42')).toEqual(DEFAULT_PREFS);
  });

  it('keeps valid values and ignores invalid ones', () => {
    const prefs = parsePrefs(
      JSON.stringify({
        scene: 'beach',
        zoom: 999,
        meteors: false,
        favorites: ['a', 1],
        unknown: true,
      }),
    );

    expect(prefs.scene).toBe('beach');
    expect(prefs.zoom).toBe(DEFAULT_PREFS.zoom);
    expect(prefs.meteors).toBe(false);
    expect(prefs.favorites).toBeNull();
    expect('unknown' in prefs).toBe(false);
  });

  it('turns the exact astronomical height on by default', () => {
    expect(DEFAULT_PREFS.exactHeight).toBe(true);
  });
});
