/**
 * Checks the weight of the app as installed on the TV (run by `pnpm --filter calm-tv size`, after a
 * build, and by CI): the files of the build, the Tizen icon and manifest, uncompressed. Your own app
 * icons (`app-icons/`) are not counted: they are not part of Calm TV. Over the budget, it fails: the
 * website promises an app under 100 kB.
 */

import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/** 100 kB, as the website says (1 kB = 1000 bytes). */
export const MAX_APP_BYTES = 100_000;

const ROOT = new URL('..', import.meta.url).pathname;

/** Whether a file of the build is part of the app (your own icons and a built package are not). */
export const counts = (path: string): boolean =>
  !path.startsWith('app-icons/') && !path.endsWith('.wgt');

function files(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(folder, entry.name)) : [join(folder, entry.name)],
  );
}

if (import.meta.main) {
  const dist = join(ROOT, 'dist');
  const app = [
    ...files(dist).filter((file) => counts(relative(dist, file))),
    join(ROOT, 'tizen', 'icon.png'),
    join(ROOT, 'tizen', 'config.xml'),
  ].map((file) => ({ file: relative(ROOT, file), bytes: statSync(file).size }));
  const total = app.reduce((sum, { bytes }) => sum + bytes, 0);

  // A sorted copy (toSorted is ES2023, past the ES2022 that the TV's tsconfig, shared, allows).
  // eslint-disable-next-line unicorn/no-array-sort
  for (const { file, bytes } of [...app].sort((a, b) => b.bytes - a.bytes)) {
    console.log(`${(bytes / 1000).toFixed(1).padStart(6)} kB  ${file}`);
  }
  console.log(
    `${(total / 1000).toFixed(1).padStart(6)} kB  in all (budget: ${MAX_APP_BYTES / 1000} kB)`,
  );
  if (total > MAX_APP_BYTES) {
    console.error(`✗ Calm TV weighs ${total - MAX_APP_BYTES} bytes too much.`);
    process.exit(1);
  }
}
