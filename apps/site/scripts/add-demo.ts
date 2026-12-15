/**
 * Puts the browser demo (the TV app's build, apps/tv/dist) under /demo/ of the site, through public/demo:
 * served by `astro dev` and copied by `astro build`. `pnpm build` builds the TV app first (pnpm builds the
 * workspace packages in dependency order); `pnpm dev` builds it itself.
 * Its build uses relative URLs, so it works from this sub-path.
 */

import { cpSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const SITE = new URL('..', import.meta.url).pathname;
const APP = join(SITE, '..', 'tv', 'dist');

if (!existsSync(join(APP, 'index.html'))) {
  console.error(`✗ ${APP} not found: build the TV app first ("pnpm build" from the root).`);
  process.exit(1);
}
rmSync(join(SITE, 'public', 'demo'), { force: true, recursive: true });
cpSync(APP, join(SITE, 'public', 'demo'), { recursive: true });
console.log('✓ demo added under /demo/');
