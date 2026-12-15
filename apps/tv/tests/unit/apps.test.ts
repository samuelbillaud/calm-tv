import { describe, expect, it } from 'vitest';

import { type InstalledApp, isUserApp } from '../../src/lib/apps.ts';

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
