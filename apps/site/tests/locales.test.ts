import { describe, expect, it } from 'vitest';

import { languageLinks, localeOf, localizedPath } from '../src/i18n/locales.ts';

const BASE = '/calm-tv';

describe('localeOf', () => {
  it('reads the language from the path', () => {
    expect(localeOf('/calm-tv/', BASE)).toBe('en');
    expect(localeOf('/calm-tv/fr/', BASE)).toBe('fr');
    expect(localeOf('/calm-tv/fr', BASE)).toBe('fr');
    expect(localeOf('/calm-tv/fr/docs/tv-setup/', BASE)).toBe('fr');
    expect(localeOf('/calm-tv/docs/french-tips/', BASE)).toBe('en');
  });
});

describe('localizedPath', () => {
  it('gives the same page in the other language', () => {
    expect(localizedPath('/calm-tv/docs/tv-setup/', BASE, 'fr')).toBe('/calm-tv/fr/docs/tv-setup/');
    expect(localizedPath('/calm-tv/fr/docs/tv-setup/', BASE, 'en')).toBe('/calm-tv/docs/tv-setup/');
    expect(localizedPath('/calm-tv/', BASE, 'fr')).toBe('/calm-tv/fr/');
    expect(localizedPath('/calm-tv/fr/', BASE, 'en')).toBe('/calm-tv/');
  });

  it('accepts a base with a trailing slash', () => {
    expect(localizedPath('/calm-tv/', '/calm-tv/', 'fr')).toBe('/calm-tv/fr/');
  });
});

describe('languageLinks', () => {
  it('lists every language and marks the current one', () => {
    expect(languageLinks('/calm-tv/fr/', BASE)).toEqual([
      { code: 'en', label: 'EN', name: 'English', href: '/calm-tv/', current: false },
      { code: 'fr', label: 'FR', name: 'Français', href: '/calm-tv/fr/', current: true },
    ]);
  });
});
