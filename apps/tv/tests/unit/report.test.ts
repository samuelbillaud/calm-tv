import type { NetworkInterfaceInfo } from 'node:os';

import { describe, expect, it } from 'vitest';

import {
  appendTo,
  describePart,
  hostAddressFor,
  LOCAL_API_ORIGIN,
  parsePart,
  reportFileName,
  reportManifest,
} from '../../scripts/report.ts';
import { appsToAsk, redact, WATCHED_APPS } from '../../src/lib/report.ts';

const MANIFEST = '<widget>\n  <name>Calm TV</name>\n</widget>\n';

const ipv4 = (address: string, internal = false): NetworkInterfaceInfo => ({
  address,
  netmask: '255.255.255.0',
  family: 'IPv4',
  mac: '00:00:00:00:00:00',
  internal,
  cidr: null,
});

describe('reportManifest', () => {
  it('adds the network access of a report build, before the end of the manifest', () => {
    const xml = reportManifest(MANIFEST, 'http://192.168.1.10:8765');

    expect(xml).toContain('http://tizen.org/privilege/internet');
    expect(xml).toContain('<access origin="http://192.168.1.10:8765" subdomains="false"/>');
    expect(xml).toContain(`<access origin="${LOCAL_API_ORIGIN}" subdomains="false"/>`);
    expect(xml.trimEnd().endsWith('</widget>')).toBe(true);
  });

  it('refuses anything that is not a manifest', () => {
    expect(() => reportManifest('<html></html>', 'http://x')).toThrow();
  });
});

describe('hostAddressFor', () => {
  it("takes the address on the TV's network", () => {
    const interfaces = {
      lo0: [ipv4('127.0.0.1', true)],
      utun3: [ipv4('10.8.0.2')],
      en0: [ipv4('192.168.68.56')],
    };

    expect(hostAddressFor('192.168.68.52', interfaces)).toBe('192.168.68.56');
  });

  it('falls back to the first external address, or nothing', () => {
    expect(hostAddressFor('192.168.1.2', { en0: [ipv4('10.0.0.5')] })).toBe('10.0.0.5');
    expect(hostAddressFor('192.168.1.2', { lo0: [ipv4('127.0.0.1', true)] })).toBeNull();
  });
});

describe('reportFileName', () => {
  it('is dated and safe on every file system', () => {
    expect(reportFileName(new Date('2026-12-15T20:04:11.123Z'))).toBe(
      'tv-report-2026-12-15T20-04-11.json',
    );
  });
});

describe('parsePart', () => {
  it('reads a step sent by a report build', () => {
    expect(parsePart('{"step":"apps","data":[1]}')).toEqual({ step: 'apps', data: [1] });
  });

  it('rejects anything else, and step names that are not plain words', () => {
    expect(parsePart('not json')).toBeNull();
    expect(parsePart('{"data":1}')).toBeNull();
    expect(parsePart('{"step":"../x","data":1}')).toBeNull();
    expect(parsePart('null')).toBeNull();
  });
});

describe('describePart', () => {
  it('counts the apps, and those shown', () => {
    const data = [{ show: true }, { show: false }, { show: true }];

    expect(describePart({ step: 'apps', data })).toBe('apps: 3 entries (2 shown)');
  });

  it('shows an error, or just the step', () => {
    expect(describePart({ step: 'running', data: 'Error: refused' })).toBe(
      'running: Error: refused',
    );
    expect(describePart({ step: 'localApi', data: {} })).toBe('localApi');
  });
});

describe('redact', () => {
  it('removes what identifies the TV, at any depth', () => {
    const device = {
      device: {
        duid: 'uuid:1234',
        wifiMac: 'e0:03:6b:00:00:00',
        id: 'uuid:5678',
        ip: '192.168.1.2',
        developerIP: '192.168.1.3',
        name: 'TV S&E',
        udn: 'uuid:9',
        modelName: 'TQ50Q68CAUXXC',
        developerMode: '1',
      },
      version: '2.0.25',
    };

    expect(redact(device)).toEqual({
      device: { modelName: 'TQ50Q68CAUXXC', developerMode: '1' },
      version: '2.0.25',
    });
  });

  it('keeps values that are not objects', () => {
    expect(redact('text')).toBe('text');
    expect(redact([1, { serialNumber: 'x', ok: true }])).toEqual([1, { ok: true }]);
  });
});

describe('appsToAsk', () => {
  it('asks about the watched apps, Calm TV and what runs, once each', () => {
    const youtube = WATCHED_APPS.YouTube ?? '';

    expect(appsToAsk('CalmTvHome.CalmTV', [youtube, 'org.tizen.x'])).toEqual([
      ...Object.values(WATCHED_APPS),
      'CalmTvHome.CalmTV',
      'org.tizen.x',
    ]);
  });
});

describe('appendTo', () => {
  it('keeps every line of the watcher, in order', () => {
    expect(appendTo(undefined, 'a')).toEqual(['a']);
    expect(appendTo(['a'], 'b')).toEqual(['a', 'b']);
    expect(appendTo('not a list', 'c')).toEqual(['c']);
  });
});
