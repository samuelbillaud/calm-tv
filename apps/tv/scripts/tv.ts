/**
 * Packages, installs and starts Calm TV on a Samsung TV, with the Tizen Studio command line tools.
 *
 *   pnpm tv:package    build + sign → release/calm-tv-<version>.wgt
 *   pnpm tv:install    install the package on the TV
 *   pnpm tv:run        start it
 *   pnpm tv:probe      read what the TV allows (read only) → release/tv-probe-<date>.md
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
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

import { formatReport, PROBES, summaryLine, toResult, verdict } from './probe.ts';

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
    run('pnpm', ['build']);
    const manifest = readFileSync(join(ROOT, 'tizen', 'config.xml'), 'utf8').replace(
      /(<widget[^>]*\sversion=")[^"]*/,
      `$1${version}`,
    );

    writeFileSync(join(DIST, 'config.xml'), manifest);
    copyFileSync(join(ROOT, 'tizen', 'icon.png'), join(DIST, 'icon.png'));
    run(tizen, ['package', '--type', 'wgt', '--sign', required('TIZEN_PROFILE'), '--', DIST]);
    const built = readdirSync(DIST).find((file) => file.endsWith('.wgt'));

    if (!built) {
      fail('Tizen did not produce a .wgt file.');
    }
    mkdirSync(RELEASE, { recursive: true });
    renameSync(join(DIST, built), wgt);
    console.log(`\n✓ ${wgt}`);
  },

  install() {
    if (!existsSync(wgt)) {
      fail(`${wgt} not found. Run "pnpm tv:package" first.`);
    }
    const target = connect();

    run(tizen, ['install', '--name', basename(wgt), '--target', target, '--', RELEASE]);
  },

  run() {
    run(tizen, ['run', '--pkgid', APP_ID, '--target', connect()]);
  },

  // Step 1 of docs/home-button.md. Only reads: see scripts/probe.ts.
  probe() {
    const target = connect();
    const results = PROBES.map((probe) => {
      const answer = spawnSync(sdb, ['-s', target, ...probe.args], {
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
};

/** Connects sdb to the TV and returns its device name (as listed by `sdb devices`). */
function connect(): string {
  const ip = required('TV_IP');

  if (!existsSync(sdb)) {
    fail(
      `sdb not found at ${sdb}. Install Tizen Studio, or set TIZEN_STUDIO. See docs/tv-setup.md.`,
    );
  }
  run(sdb, ['connect', ip]);
  const devices = execFileSync(sdb, ['devices'], { encoding: 'utf8' });
  const line = devices.split('\n').find((l) => l.startsWith(ip));
  const name = line?.trim().split(/\s+/).pop();

  if (!name) {
    fail(`The TV at ${ip} is not listed by sdb. Is developer mode on, with this computer's IP?`);
  }

  return name;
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
