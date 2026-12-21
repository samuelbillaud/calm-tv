/**
 * The Home watcher in Calm TV's package (docs/home-button.md): `pnpm tv:package --home-watcher`
 * adds it, a plain `pnpm tv:package` leaves it out, and installing that package removes it from the
 * TV: the way back is one command.
 */

import { LOCAL_API_ORIGIN } from './report.ts';

/** Where the service's script goes in the package. */
export const WATCHER_SCRIPT = 'service/home-watcher.js';
/** The service's ID on the TV. */
export const WATCHER_ID = 'CalmTvHome.HomeWatcher';

export type WatcherBuild = 'none' | 'trial' | 'on';

/** `--home-watcher` (it acts) or `--home-watcher=trial` (it only logs), among the arguments. */
export function watcherBuild(args: readonly string[]): WatcherBuild {
  if (args.includes('--home-watcher=trial')) {
    return 'trial';
  }

  return args.includes('--home-watcher') ? 'on' : 'none';
}

/**
 * The manifest with the watcher: a service started with the TV and restarted if it stops, which
 * may ask the TV's local API (on the TV itself) which app is on screen.
 */
export function watcherManifest(xml: string): string {
  if (!xml.includes('</widget>')) {
    throw new Error('Not a Tizen manifest: </widget> is missing.');
  }
  const additions = [
    // No double hyphen in an XML comment: the packager refuses it.
    '  <!-- Home watcher: see docs/home-button.md -->',
    `  <tizen:service id="${WATCHER_ID}" type="ui" on-boot="true" auto-restart="true">`,
    `    <tizen:content src="${WATCHER_SCRIPT}"/>`,
    '    <tizen:name>Calm TV Home watcher</tizen:name>',
    '  </tizen:service>',
    '  <tizen:privilege name="http://tizen.org/privilege/internet"/>',
    `  <access origin="${LOCAL_API_ORIGIN}" subdomains="false"/>`,
  ];
  // A report build already has the privilege and the access: each line only once.
  const missing = additions.filter((line) => !xml.includes(line.trim()));

  return xml.replace('</widget>', `${missing.join('\n')}\n</widget>`);
}
