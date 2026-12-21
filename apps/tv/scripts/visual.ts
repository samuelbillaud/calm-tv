/**
 * The screenshot comparisons, on this computer, while CI cannot run them (`pnpm test:visual:docker`,
 * Docker needed). The official references are taken on CI's Linux, which draws text a little
 * differently from Playwright's Docker image: compared with them, every screenshot differs. So this
 * compares the working tree with another version instead (`main` unless given), both drawn in the same
 * image, the one of the Playwright version Calm TV uses:
 *
 *   pnpm test:visual:docker            the working tree against main
 *   pnpm test:visual:docker <ref>      against any branch, tag or commit
 *
 * Only what git would publish goes into the container: the files it tracks, and new ones it does not
 * ignore. `.env.local`, certificates and your own app icons stay out. The official references are left
 * untouched: they are made on CI (screenshots.yml).
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const APP = new URL('..', import.meta.url).pathname;
const ROOT = join(APP, '..', '..');
const SCREENSHOTS = 'apps/tv/tests/visual/__screenshots__';
/** Kept between runs: the packages are downloaded once. */
const STORE_VOLUME = 'calm-tv-visual-pnpm-store';

/** Playwright's own image for a version: its browsers and the system they were built for. */
export const playwrightImage = (version: string): string =>
  `mcr.microsoft.com/playwright:v${version}-noble`;

/**
 * What runs in the container: the references are taken from the base, then the working tree is
 * compared with them. Quiet, but for the comparison itself.
 */
export function containerScript(pnpmVersion: string): string {
  const install =
    'pnpm install --frozen-lockfile > /dev/null && ' +
    'pnpm --filter calm-tv exec playwright install chromium --only-shell > /dev/null';

  return [
    'set -e',
    `npm install --global pnpm@${pnpmVersion} > /dev/null 2>&1`,
    'export npm_config_store_dir=/pnpm-store',
    `cd /visual/base && ${install}`,
    'echo "References taken from the base…"',
    'pnpm test:visual:update > /dev/null',
    `rm -rf /visual/head/${SCREENSHOTS}`,
    `cp -r /visual/base/${SCREENSHOTS} /visual/head/${SCREENSHOTS}`,
    `cd /visual/head && ${install}`,
    'pnpm test:visual',
  ].join('\n');
}

/** A version field (`pnpm@12.29.0`, `1.66.0`, `^1.66.0`) without its prefix. */
export const bareVersion = (value: string): string => value.replace(/^.*@|^[\^~]/g, '');

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

if (import.meta.main) {
  const base = process.argv[2] ?? 'main';
  const docker = spawnSync('docker', ['info'], { stdio: 'ignore' });

  if (docker.status !== 0) {
    fail('Docker is not running: start it, then try again.');
  }
  const app = JSON.parse(readFileSync(join(APP, 'package.json'), 'utf8')) as {
    devDependencies: Record<string, string>;
  };
  const root = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
    packageManager: string;
  };
  const playwright = app.devDependencies.playwright;

  if (!playwright) {
    fail('Playwright is not in apps/tv/package.json.');
  }
  const image = playwrightImage(bareVersion(playwright));
  const work = mkdtempSync(join(tmpdir(), 'calm-tv-visual-'));
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', ROOT, ...args], { maxBuffer: 512 * 1024 * 1024 });

  // The base, as git has it.
  mkdirSync(join(work, 'base'));
  execFileSync('tar', ['-x', '-C', join(work, 'base')], { input: git('archive', base) });
  // The working tree, as git would publish it (a file deleted but not yet committed is left out).
  const files = git('ls-files', '--cached', '--others', '--exclude-standard', '-z')
    .toString()
    .split('\0')
    .filter((file) => file && existsSync(join(ROOT, file)));
  const archive = execFileSync('tar', ['-c', '-C', ROOT, '--null', '-T', '-', '-f', '-'], {
    input: files.join('\0'),
    maxBuffer: 512 * 1024 * 1024,
  });

  mkdirSync(join(work, 'head'));
  execFileSync('tar', ['-x', '-C', join(work, 'head')], { input: archive });
  console.log(`Comparing the working tree with ${base}, in ${image}…`);
  const run = spawnSync(
    'docker',
    [
      'run',
      '--rm',
      '--ipc=host',
      '-v',
      `${work}:/visual`,
      '-v',
      `${STORE_VOLUME}:/pnpm-store`,
      image,
      'bash',
      '-c',
      containerScript(bareVersion(root.packageManager)),
    ],
    { stdio: 'inherit' },
  );

  if (run.status !== 0) {
    fail(
      `Some screenshots differ from ${base}: see the *-diff.png files in ` +
        `${join(work, 'head', 'apps', 'tv', '.vitest', 'attachments')}. If only the edges of the ` +
        'focused tile differ, run it again: that one is not always drawn the same (about one run ' +
        'in three).',
    );
  }
  rmSync(work, { recursive: true, force: true });
  console.log(`\n✓ Every screenshot matches ${base}.`);
}
