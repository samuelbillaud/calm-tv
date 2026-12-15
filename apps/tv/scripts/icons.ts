/**
 * Draws the app's images from the logo, docs/images/logo.svg (run by `pnpm --filter calm-tv icons`):
 *   - tizen/icon.png, 512 px, square: the TV's launcher rounds it itself;
 *   - public/favicon.png, 180 px, with the logo's rounded corners (the website copies it);
 *   - docs/images/social-preview.png, 1280 × 640: the repository's image when its link is shared, to upload in
 *     GitHub's Settings › General › Social preview (GitHub has no API for it).
 * Run it again after changing the logo, and commit the images.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

import { indexedPng } from './png.ts';

const APP = new URL('..', import.meta.url).pathname;
const REPO = join(APP, '..', '..');
const LOGO = readFileSync(join(REPO, 'docs', 'images', 'logo.svg'), 'utf8');
const ICONS = [
  { file: join(APP, 'tizen', 'icon.png'), size: 512, rounded: false },
  { file: join(APP, 'public', 'favicon.png'), size: 180, rounded: true },
];
const SOCIAL_PREVIEW = join(REPO, 'docs', 'images', 'social-preview.png');

/** The logo at a given size; square drops the clip of the corners, so the picture fills the icon. */
const sizedLogo = (size: number, rounded: boolean): string =>
  (rounded ? LOGO : LOGO.replace(/ rx="112"/, '')).replace(
    '<svg ',
    `<svg width="${size}" height="${size}" `,
  );

// The evening sky of the website's home page, behind the logo and the name.
const PREVIEW_PAGE = `
  <body style="margin:0;width:1280px;height:640px;display:flex;align-items:center;justify-content:center;gap:56px;
    font-family:-apple-system,BlinkMacSystemFont,'Inter','Segoe UI',sans-serif;color:#fff;
    background:linear-gradient(180deg,#10142b 0%,#2a2f66 45%,#6a5ac8 78%,#d98ba0 100%)">
    ${sizedLogo(240, true)}
    <div>
      <div style="font-size:96px;font-weight:700;letter-spacing:-0.03em;line-height:1">Calm TV</div>
      <div style="margin-top:20px;font-size:34px;opacity:.82">A calm, ad-free home screen<br>for Samsung TVs.</div>
    </div>
  </body>`;

const browser = await chromium.launch();

async function drawIcon({ file, size, rounded }: (typeof ICONS)[number]) {
  const page = await browser.newPage();
  // The logo's pixels, drawn on a canvas: transparent where the logo is not.
  const pixels = await page.evaluate(
    async ({ svg, side }) => {
      const image = new Image();

      image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: side, height: side });
      const context = canvas.getContext('2d');

      context?.drawImage(image, 0, 0, side, side);

      return [...(context?.getImageData(0, 0, side, side).data ?? [])];
    },
    { svg: sizedLogo(size, rounded), side: size },
  );

  // In a palette: a third of the weight of a full-colour PNG, the same to the eye (see png.ts).
  writeFileSync(file, indexedPng(size, size, Uint8Array.from(pixels)));
  await page.close();
  console.log(`✓ ${file.slice(REPO.length + 1)} (${size} px)`);
}

async function drawSocialPreview() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });

  await page.setContent(PREVIEW_PAGE);
  await page.screenshot({ path: SOCIAL_PREVIEW });
  await page.close();
  console.log(`✓ ${SOCIAL_PREVIEW.slice(REPO.length + 1)} (1280 × 640)`);
}

await Promise.all([...ICONS.map(drawIcon), drawSocialPreview()]);
await browser.close();
