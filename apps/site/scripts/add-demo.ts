/**
 * Puts the browser demo (the TV app's build, apps/tv/dist) under /demo/ of the site's build.
 * The TV app is built first: pnpm builds the workspace packages in dependency order.
 * Its build uses relative URLs, so it works from this sub-path.
 */

import { cpSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SITE = new URL('..', import.meta.url).pathname;
const APP = join(SITE, '..', 'tv', 'dist');

if (!existsSync(join(APP, 'index.html'))) {
  console.error(`✗ ${APP} not found: build the TV app first ("pnpm build" from the root).`);
  process.exit(1);
}
cpSync(APP, join(SITE, 'dist', 'demo'), { recursive: true });
console.log('✓ demo added under /demo/');
