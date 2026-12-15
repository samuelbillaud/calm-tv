import { describe, expect, it } from 'vitest';

import { type InstalledApp, iconsByAppId, isUserApp, shortName } from '../../src/lib/apps.ts';

const app = (id: string, packageId: string, show = true): InstalledApp => ({ id, packageId, show });

describe('isUserApp', () => {
  it('keeps the apps from the Samsung store', () => {
    expect(isUserApp(app('9Ur5IzDKqV.TizenYouTube', '9Ur5IzDKqV'))).toBe(true);
    expect(isUserApp(app('MCmYXNxgcu.DisneyPlus', 'MCmYXNxgcu'))).toBe(true);
  });

  it("keeps Samsung's preinstalled apps that people use", () => {
    expect(isUserApp(app('org.tizen.netflix-app', 'org.tizen.netflix-app'))).toBe(true);
    expect(isUserApp(app('org.tizen.primevideo', 'org.tizen.primevideo'))).toBe(true);
    expect(isUserApp(app('org.tizen.primevideo-dummy', 'org.tizen.primevideo'))).toBe(false);
  });

  it('leaves out the parts of the system, even when they say they can be shown', () => {
    expect(isUserApp(app('com.samsung.tv.acm-watcher', 'com.samsung.tv.acm-watcher'))).toBe(false);
    expect(isUserApp(app('org.tizen.settings', 'org.tizen.settings'))).toBe(false);
    expect(isUserApp(app('ABCDEFGHI.Short', 'ABCDEFGHI'))).toBe(false);
    expect(isUserApp(app('ABCDEFGHIJK.Long', 'ABCDEFGHIJK'))).toBe(false);
    expect(isUserApp(app('25emanual2.emanual', '25emanual2'))).toBe(false);
  });

  it('leaves out hidden apps', () => {
    expect(isUserApp(app('9Ur5IzDKqV.Service', '9Ur5IzDKqV', false))).toBe(false);
    expect(isUserApp(app('org.tizen.netflix-app', 'org.tizen.netflix-app', false))).toBe(false);
  });
});

describe('shortName', () => {
  it('drops the tagline of a store name', () => {
    expect(shortName('Spotify - Music and Podcasts')).toBe('Spotify');
    expect(shortName('TF1+ : Streaming, TV en Direct')).toBe('TF1+');
    expect(shortName('Plex | Stream Movies')).toBe('Plex');
    expect(shortName('Molotov – TV en direct')).toBe('Molotov');
  });

  it('keeps names without a tagline, and hyphens inside a word', () => {
    expect(shortName('Disney+')).toBe('Disney+');
    expect(shortName('Wi-Fi Direct')).toBe('Wi-Fi Direct');
    expect(shortName('  ARTE ')).toBe('ARTE');
  });
});

describe('iconsByAppId', () => {
  it('names each icon after its app, with its path in the build', () => {
    expect(iconsByAppId(['znCs95n93Q.OqeeTV.png', 'org.tizen.netflix-app.svg'])).toEqual({
      'znCs95n93Q.OqeeTV': 'app-icons/znCs95n93Q.OqeeTV.png',
      'org.tizen.netflix-app': 'app-icons/org.tizen.netflix-app.svg',
    });
  });

  it('ignores files that are not images, and hidden files', () => {
    expect(iconsByAppId(['notes.txt', '.DS_Store', '.hidden.png', 'README'])).toEqual({});
  });

  it('keeps one icon per app', () => {
    expect(iconsByAppId(['a.webp', 'a.png'])).toEqual({ a: 'app-icons/a.png' });
  });
});
