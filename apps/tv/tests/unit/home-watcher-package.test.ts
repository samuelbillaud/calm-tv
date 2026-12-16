import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { watcherBuild, watcherManifest } from '../../scripts/home-watcher.ts';
import { reportManifest } from '../../scripts/report.ts';

const config = readFileSync(new URL('../../tizen/config.xml', import.meta.url), 'utf8');

describe('the Home watcher in the package', () => {
  it('is only there when asked for', () => {
    expect(watcherBuild(['package'])).toBe('none');
    expect(watcherBuild(['package', '--home-watcher'])).toBe('on');
    expect(watcherBuild(['package', '--home-watcher=trial'])).toBe('trial');
  });

  it('is a service started with the TV, allowed to ask the local API only', () => {
    const xml = watcherManifest(config);

    expect(xml).toContain('<tizen:service id="CalmTvHome.HomeWatcher"');
    expect(xml).toContain('on-boot="true"');
    expect(xml).toContain('<tizen:content src="service/home-watcher.js"/>');
    expect(xml).toContain('<access origin="http://127.0.0.1:8001" subdomains="false"/>');
    expect(xml.indexOf('</tizen:service>')).toBeLessThan(xml.indexOf('</widget>'));
  });

  it('stays valid XML: no double hyphen inside a comment', () => {
    for (const comment of watcherManifest(config).match(/<!--[\s\S]*?-->/g) ?? []) {
      expect(comment.slice(4, -3)).not.toContain('--');
    }
  });

  it('asks for the internet privilege and the local API once, with a report build too', () => {
    const xml = watcherManifest(reportManifest(config, 'http://192.168.1.2:8765'));

    expect(xml.match(/privilege\/internet"/g)).toHaveLength(1);
    expect(xml.match(/127\.0\.0\.1:8001/g)).toHaveLength(1);
  });

  it('leaves the normal manifest alone', () => {
    expect(config).not.toContain('tizen:service');
  });
});
