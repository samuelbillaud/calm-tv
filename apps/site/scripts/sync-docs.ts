/**
 * Copies the repository's docs into the site before every dev, build and check (see docs.ts):
 *   docs/*.md           → src/content/docs/docs/<slug>.md      (pages under /docs/)
 *   docs/images/        → src/assets/docs/                      (for the home page)
 *   apps/tv/public/favicon.png → public/favicon.png
 * The copies are generated: git ignores them, edit the originals.
 */

import {
  copyFileSync,
  cpSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

import { toPage } from './docs.ts';

const SITE = new URL('..', import.meta.url).pathname;
const REPO = join(SITE, '..', '..');
const DOCS = join(REPO, 'docs');
const PAGES = join(SITE, 'src', 'content', 'docs', 'docs');
const IMAGES = join(SITE, 'src', 'assets', 'docs');
const PUBLIC = join(SITE, 'public');

rmSync(PAGES, { recursive: true, force: true });
mkdirSync(PAGES, { recursive: true });
const files = readdirSync(DOCS).filter((file) => file.endsWith('.md'));

for (const file of files) {
  const { slug, content } = toPage(file, readFileSync(join(DOCS, file), 'utf8'));

  writeFileSync(join(PAGES, `${slug}.md`), content);
}

rmSync(IMAGES, { recursive: true, force: true });
cpSync(join(DOCS, 'images'), IMAGES, { recursive: true });
mkdirSync(PUBLIC, { recursive: true });
copyFileSync(join(REPO, 'apps', 'tv', 'public', 'favicon.png'), join(PUBLIC, 'favicon.png'));

console.log(`✓ ${files.length} pages and the images synced from docs/`);
