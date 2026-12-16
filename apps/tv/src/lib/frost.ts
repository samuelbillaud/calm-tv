/**
 * The frosted background of the menus and Applications, drawn once instead of blurred live (pure).
 *
 * `backdrop-filter` blurs what is behind a panel again at every frame, which cost the TV most of its
 * frames. The sky and the landscape barely change: they are drawn once, very small, into an image
 * that is blurred and stretched under the panels (see src/ui/frost.ts).
 */

/** What the sky shows, as the sky renderer last painted it. */
export interface FrostScene {
  /** Top, middle and horizon colours of the sky. */
  sky: readonly [string, string, string];
  /** Disc of the sun and of the moon, in stage pixels, with their opacity (0 when hidden). */
  sun: { x: number; y: number; r: number; opacity: number; colour: string };
  moon: { x: number; y: number; r: number; opacity: number };
}

const STAGE_W = 1920;
const STAGE_H = 1080;

const disc = (body: { x: number; y: number; r: number; opacity: number }, colour: string) =>
  body.opacity > 0
    ? `<circle cx="${body.x}" cy="${body.y}" r="${body.r}" fill="${colour}" opacity="${body.opacity}"/>`
    : '';

/** One SVG of the whole background: sky, bodies, then the landscape (an SVG of its own) above. */
export function frostSvg(scene: FrostScene, land: string): string {
  const [top, middle, horizon] = scene.sky;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${STAGE_W}" height="${STAGE_H}" viewBox="0 0 ${STAGE_W} ${STAGE_H}">`,
    '<defs><linearGradient id="frost-sky" x1="0" y1="0" x2="0" y2="1">',
    `<stop offset="0" stop-color="${top}"/><stop offset=".36" stop-color="${middle}"/>`,
    `<stop offset=".6" stop-color="${horizon}"/><stop offset="1" stop-color="${horizon}"/>`,
    '</linearGradient></defs>',
    `<rect width="${STAGE_W}" height="${STAGE_H}" fill="url(#frost-sky)"/>`,
    disc(scene.sun, scene.sun.colour),
    disc(scene.moon, '#f2ecd6'),
    land,
    '</svg>',
  ].join('');
}
