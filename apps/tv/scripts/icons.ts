/**
 * Draws the app's icons from the logo, docs/images/logo.svg (run by `pnpm --filter calm-tv icons`):
 *   - tizen/icon.png, 512 px, square: the TV's launcher rounds it itself;
 *   - public/favicon.png, 180 px, with the logo's rounded corners (the website copies it).
 * Run it again after changing the logo, and commit the two images.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const APP = new URL('..', import.meta.url).pathname;
const LOGO = readFileSync(join(APP, '..', '..', 'docs', 'images', 'logo.svg'), 'utf8');
const ICONS = [
  { file: join(APP, 'tizen', 'icon.png'), size: 512, rounded: false },
  { file: join(APP, 'public', 'favicon.png'), size: 180, rounded: true },
];

const browser = await chromium.launch();

async function draw({ file, size, rounded }: (typeof ICONS)[number]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  // Square: the clip of the corners is dropped, so the picture fills the icon.
  const svg = rounded ? LOGO : LOGO.replace(/ rx="112"/, '');

  await page.setContent(
    `<body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body>`,
  );
  await page.screenshot({ path: file, omitBackground: rounded });
  await page.close();
  console.log(`✓ ${file.slice(APP.length)} (${size} px)`);
}

await Promise.all(ICONS.map(draw));
await browser.close();
