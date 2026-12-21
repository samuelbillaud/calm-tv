/**
 * Packages, installs and starts Calm TV on a Samsung TV, with the Tizen Studio command line tools.
 *
 *   pnpm tv:package    build + sign → release/calm-tv-<version>.wgt
 *   pnpm tv:install    install the package on the TV
 *   pnpm tv:run        start it
 *   pnpm tv:probe      read what the TV allows (read only) → release/tv-probe-<date>.md
 *   pnpm tv:report     install a report build and receive what the TV's public APIs tell
 *                      → release/tv-report-<date>.json (then tv:package + tv:install to go back)
 *
 * Settings (environment variables, or a .env.local file next to package.json):
 *   TV_IP              IP address of the TV (developer mode must point to this computer)
 *   TIZEN_PROFILE      name of the Samsung certificate profile created in Tizen Studio
 *   TIZEN_STUDIO       Tizen Studio folder (default: ~/tizen-studio)
 *
 * See docs/tv-setup.md for the one-time setup.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { homedir, networkInterfaces } from 'node:os';
import { basename, join } from 'node:path';

import { WATCHER_ID, WATCHER_SCRIPT, watcherBuild, watcherManifest } from './home-watcher.ts';
import {
  type SdbDevice,
  formatReport,
  PROBES,
  sdbDevice,
  summaryLine,
  toResult,
  verdict,
} from './probe.ts';
import {
  appendTo,
  describePart,
  hostAddressFor,
  MAX_REPORT_BYTES,
  parsePart,
  REPORT_PORT,
  reportFileName,
  reportManifest,
} from './report.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const DIST = join(ROOT, 'dist');
const RELEASE = join(ROOT, 'release');
const APP_ID = 'CalmTvHome.CalmTV';
const PROBE_TIMEOUT_MS = 15_000;

loadEnvFile(join(ROOT, '.env.local'));

const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
  version: string;
};
const studio = process.env.TIZEN_STUDIO ?? join(homedir(), 'tizen-studio');
const tizen = join(studio, 'tools', 'ide', 'bin', 'tizen');
const sdb = join(studio, 'tools', 'sdb');
const wgt = join(RELEASE, `calm-tv-${version}.wgt`);

const commands: Record<string, () => void> = {
  package() {
    buildPackage((manifest) => manifest);
  },

  install() {
    if (!existsSync(wgt)) {
      fail(`${wgt} not found. Run "pnpm tv:package" first.`);
    }
    installPackage(connect().name);
  },

  run() {
    run(tizen, ['run', '--pkgid', APP_ID, '--target', connect().name]);
  },

  // Step 1 of docs/home-button.md. Only reads: see scripts/probe.ts.
  probe() {
    // `sdb -s` takes the device's serial (IP and port), not the name `tizen --target` takes.
    const { serial } = connect();
    const results = PROBES.map((probe) => {
      const answer = spawnSync(sdb, ['-s', serial, ...probe.args], {
        encoding: 'utf8',
        timeout: PROBE_TIMEOUT_MS,
      });
      const result = toResult(probe, {
        status: answer.status,
        stdout: answer.stdout ?? '',
        stderr: answer.stderr ?? String(answer.error ?? ''),
        timedOut: answer.error?.message.includes('ETIMEDOUT') ?? false,
      });

      console.log(summaryLine(result));

      return result;
    });
    const date = new Date();
    const report = join(
      RELEASE,
      `tv-probe-${date.toISOString().slice(0, 19).replace(/:/g, '-')}.md`,
    );

    mkdirSync(RELEASE, { recursive: true });
    writeFileSync(report, formatReport(results, { date, version }));
    console.log(`\n${verdict(results).conclusion}\n\n✓ ${report}`);
  },

  // Builds Calm TV with the report code and the network access it needs, installs it, starts it,
  // and writes every report it receives. Only public APIs are used: see scripts/report.ts.
  report() {
    const host = hostAddressFor(required('TV_IP'), networkInterfaces());

    if (!host) {
      fail('No network address found on this computer.');
    }
    const origin = `http://${host}:${REPORT_PORT}`;
    const file = join(RELEASE, reportFileName(new Date()));
    const report: Record<string, unknown> = {};

    // `pnpm tv:report boot`: only the intro's runs (about a minute), without the other steps.
    // `pnpm tv:report watch --home-watcher=trial`: only the watcher's log, for trying it by hand.
    const only = ['boot', 'watch'].includes(process.argv[3] ?? '') ? (process.argv[3] ?? '') : '';
    const watcher = watcherBuild(process.argv);

    if (only === 'watch' && watcher === 'none') {
      fail('"pnpm tv:report watch" needs --home-watcher=trial (or --home-watcher).');
    }
    process.env.VITE_REPORT_URL = `${origin}/report`;
    process.env.VITE_REPORT_ONLY = only;
    buildPackage((manifest) => reportManifest(manifest, origin));
    const target = connect().name;

    createServer((request, response) => {
      const chunks: Buffer[] = [];
      let size = 0;

      response.setHeader('Access-Control-Allow-Origin', '*');
      if (request.method !== 'POST' || request.url !== '/report') {
        response.writeHead(404).end();

        return;
      }
      request.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size <= MAX_REPORT_BYTES) {
          chunks.push(chunk);
        }
      });
      request.on('end', () => {
        const part = size <= MAX_REPORT_BYTES ? parsePart(Buffer.concat(chunks).toString()) : null;

        if (!part) {
          response.writeHead(400).end();

          return;
        }
        // The watcher's lines add up; any other step is sent once.
        report[part.step] =
          part.step === 'watcher' ? appendTo(report.watcher, part.data) : part.data;
        writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`);
        response.writeHead(204).end();
        console.log(`✓ ${new Date().toLocaleTimeString()} · ${describePart(part)}`);
      });
    }).listen(REPORT_PORT, '0.0.0.0', () => {
      installPackage(target);
      run(tizen, ['run', '--pkgid', APP_ID, '--target', target]);
      if (watcher !== 'none') {
        // The service starts with the TV: started by hand, it is tried without restarting the TV.
        run(tizen, ['run', '--pkgid', WATCHER_ID, '--target', target]);
      }
      if (only === 'watch') {
        console.log(
          `\nThe Home watcher runs. Its lines are written here, and to ${file}, once Calm TV is open ` +
            'again. Ctrl+C to stop, then "pnpm tv:package" and "pnpm tv:install" to go back.\n',
        );

        return;
      }
      console.log(
        `\nWaiting for reports on ${origin}, written to ${file}. The steps come 7 s after Calm ` +
          'TV starts; the last one, "perf", presses keys by itself for about four minutes: leave the ' +
          'remote alone until it arrives. Then the measures every 20 s. Ctrl+C to ' +
          'stop, then "pnpm tv:package" and "pnpm tv:install" to go back to the normal build.\n',
      );
    });
  },
};

/** Builds and signs Calm TV into `wgt`, with the manifest given by `manifest`. */
function buildPackage(manifest: (xml: string) => string): void {
  run('pnpm', ['build']);
  const xml = readFileSync(join(ROOT, 'tizen', 'config.xml'), 'utf8').replace(
    /(<widget[^>]*\sversion=")[^"]*/,
    `$1${version}`,
  );
  // With `--home-watcher` only: without it, the package has no service, and installing it removes
  // one installed before (the way back, docs/home-button.md).
  const watcher = watcherBuild(process.argv);

  if (watcher !== 'none') {
    process.env.WATCHER_TRIAL = watcher === 'trial' ? '1' : '';
    run('pnpm', ['exec', 'vite', 'build', '--config', 'vite.service.config.ts']);
    mkdirSync(join(DIST, 'service'), { recursive: true });
    copyFileSync(join(ROOT, 'dist-service', 'home-watcher.js'), join(DIST, WATCHER_SCRIPT));
    console.log(`Home watcher: ${watcher === 'trial' ? 'trial (never launches anything)' : 'on'}`);
  }
  writeFileSync(
    join(DIST, 'config.xml'),
    watcher === 'none' ? manifest(xml) : watcherManifest(manifest(xml)),
  );
  copyFileSync(join(ROOT, 'tizen', 'icon.png'), join(DIST, 'icon.png'));
  run(tizen, ['package', '--type', 'wgt', '--sign', required('TIZEN_PROFILE'), '--', DIST]);
  const built = readdirSync(DIST).find((file) => file.endsWith('.wgt'));

  if (!built) {
    fail('Tizen did not produce a .wgt file.');
  }
  mkdirSync(RELEASE, { recursive: true });
  renameSync(join(DIST, built), wgt);
  console.log(`\n✓ ${wgt}`);
}

function installPackage(target: string): void {
  run(tizen, ['install', '--name', basename(wgt), '--target', target, '--', RELEASE]);
}

/** Connects sdb to the TV and returns it as `sdb devices` lists it. */
function connect(): SdbDevice {
  const ip = required('TV_IP');

  if (!existsSync(sdb)) {
    fail(
      `sdb not found at ${sdb}. Install Tizen Studio, or set TIZEN_STUDIO. See docs/tv-setup.md.`,
    );
  }
  run(sdb, ['connect', ip]);
  const device = sdbDevice(execFileSync(sdb, ['devices'], { encoding: 'utf8' }), ip);

  if (!device) {
    fail(`The TV at ${ip} is not listed by sdb. Is developer mode on, with this computer's IP?`);
  }

  return device;
}

function run(command: string, args: string[]): void {
  console.log(`$ ${[command.replace(homedir(), '~'), ...args].join(' ')}`);
  execFileSync(command, args, { stdio: 'inherit', cwd: ROOT });
}

function required(name: string): string {
  const value = process.env[name];

  if (!value) {
    fail(`Set ${name} (environment variable or .env.local). See docs/tv-setup.md.`);
  }

  return value;
}

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function loadEnvFile(path: string): void {
  if (!existsSync(path)) {
    return;
  }

  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const match = /^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    const key = match?.[1];
    const value = match?.[2];

    if (key !== undefined && value !== undefined && process.env[key] === undefined) {
      process.env[key] = value.replace(/^["']|["']$/g, '');
    }
  }
}

const command = process.argv[2] ?? '';
const handler = commands[command];

if (!handler) {
  fail(`Unknown command "${command}". Use: ${Object.keys(commands).join(', ')}`);
}
handler();
