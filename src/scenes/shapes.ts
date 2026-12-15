/**
 * Silhouettes, as SVG markup. Each shape is drawn with its base at (x, base) and scaled by `k`.
 *
 * Classes used by the sky renderer (src/sky/render.ts) to recolour parts with the time of day:
 *   .stroked  drawn with a stroke rather than a fill (follows the silhouette colour)
 *   .snow     snow on roofs and branches
 *   .door     lit windows and doors (brighter at night)
 *   .fireglow warm halo around a fire or a lit tree
 *   .xmas     the Christmas tree's foliage
 *   .light    string lights
 * Animated classes (.flame, .smoke, .light) are styled in src/styles/sky.css.
 */

type Shape = (x: number, base: number, k: number) => string;

const LIGHT_COLOURS = ['#ffd27a', '#ff7a6b', '#fff3cf', '#8fd8ff'];

function christmasLights(): string {
  let lights = '';
  let n = 0;

  [-52, -84, -116, -148, -180].forEach((y, row) => {
    const halfWidth = ((86 * (230 + y)) / 206) * 0.78;

    for (let lx = -halfWidth; lx <= halfWidth; lx += 24) {
      const cx = (lx + (row % 2) * 8).toFixed(1);
      const cy = y + ((lx / 24) % 2 ? 4 : -2);
      const delay = ((n * 0.37) % 2).toFixed(2);

      lights += `<circle class="light" cx="${cx}" cy="${cy}" r="4.2" fill="${LIGHT_COLOURS[n % 4]}" style="animation-delay:-${delay}s"/>`;
      n++;
    }
  });

  return lights;
}

export const SHAPES = {
  cactus: (
    x,
    b,
    k,
  ) => `<g transform="translate(${x} ${b}) scale(${k})" class="stroked" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M0 0 V-104" stroke-width="20"/><path d="M0 -44 H-24 V-70" stroke-width="13"/><path d="M0 -58 H22 V-84" stroke-width="13"/></g>`,

  pine: (x, b, k) => {
    const h = 70 * k;
    const w = h * 0.55;

    return `<path d="M${x} ${b - h} L${x + w * 0.5} ${b - h * 0.5} L${x + w * 0.22} ${b - h * 0.5} L${x + w * 0.6} ${b} L${x - w * 0.6} ${b} L${x - w * 0.22} ${b - h * 0.5} L${x - w * 0.5} ${b - h * 0.5} Z"/>`;
  },

  cypress: (x, b, k) => {
    const h = 110 * k;
    const w = 13 * k;

    return `<path d="M${x} ${b} C${x - w} ${b - h * 0.2} ${x - w * 1.05} ${b - h * 0.55} ${x} ${b - h} C${x + w * 1.05} ${b - h * 0.55} ${x + w} ${b - h * 0.2} ${x} ${b} Z"/>`;
  },

  house: (x, b, k) => `<g transform="translate(${x} ${b}) scale(${k})">
      <path d="M18 -68 V-96 H32 V-57 Z"/>
      <path d="M-42 0 V-46 H42 V0 Z"/>
      <path d="M-52 -44 L0 -86 L52 -44 Z"/>
      <path class="snow" d="M-54 -43 L0 -88 L54 -43 L47 -41 L0 -80 L-47 -41 Z"/>
      <path class="snow" d="M16 -96 H34 V-101 H16 Z"/>
      <path class="door" fill="#ffc46b" d="M-28 -34h17v15h-17Z M10 -34h17v15h-17Z"/>
      <circle class="smoke" cx="25" cy="-104" r="7"/><circle class="smoke s2" cx="25" cy="-104" r="7"/><circle class="smoke s3" cx="25" cy="-104" r="7"/></g>`,

  christmasTree: (x, b, k) => `<g transform="translate(${x} ${b}) scale(${k})">
      <circle class="fireglow" cx="0" cy="-110" r="190" fill="url(#fire-glow)"/>
      <path d="M-9 0 V-26 H9 V0 Z"/>
      <path class="xmas" d="M0 -230 L38 -172 L22 -172 L62 -112 L40 -112 L86 -26 L-86 -26 L-40 -112 L-62 -112 L-22 -172 L-38 -172 Z"/>
      <path class="snow" d="M0 -230 L20 -200 L0 -206 L-20 -200 Z M-62 -112 L-40 -112 L-50 -106 Z M62 -112 L40 -112 L50 -106 Z M-86 -26 L-60 -30 L-70 -22 Z M86 -26 L60 -30 L70 -22 Z"/>
      ${christmasLights()}
      <path fill="#ffd36b" d="M0 -252 L4.7 -241.5 L16 -240.4 L7.5 -232.8 L9.9 -221.6 L0 -227.4 L-9.9 -221.6 L-7.5 -232.8 L-16 -240.4 L-4.7 -241.5 Z"/></g>`,

  tipi: (x, b, k) => `<g transform="translate(${x} ${b}) scale(${k})">
      <path d="M-58 0 L0 -132 L58 0 Z"/>
      <path class="stroked" d="M0 -124 L-13 -162 M0 -124 L11 -160 M0 -124 L2 -168" stroke-width="3.5" stroke-linecap="round"/>
      <path class="door" fill="#ffb066" d="M-13 0 L0 -42 L13 0 Z"/></g>`,

  fire: (x, b, k) => `<g transform="translate(${x} ${b}) scale(${k})">
      <circle class="fireglow" cx="0" cy="-22" r="150" fill="url(#fire-glow)"/>
      <path d="M-26 0 L22 -10 L26 -3 L-22 7 Z M26 0 L-22 -10 L-26 -3 L22 7 Z"/>
      <path class="flame" fill="#ff8a3d" d="M0 -4 C-16 -12 -16 -34 -2 -58 C2 -40 16 -32 14 -16 C13 -8 8 -4 0 -4 Z"/>
      <path class="flame f2" fill="#ffc15e" d="M0 -4 C-10 -10 -10 -26 0 -42 C4 -30 10 -24 9 -13 C8 -7 5 -4 0 -4 Z"/>
      <path class="flame f3" fill="#fff0c4" d="M0 -4 C-5 -8 -5 -16 0 -24 C3 -17 5 -13 4 -8 C3 -5 2 -4 0 -4 Z"/></g>`,

  palm: (x, b, k) => `<g transform="translate(${x} ${b}) scale(${k})">
      <path d="M-8 0 C-12 -90 6 -180 36 -252 L44 -248 C18 -176 4 -88 8 0 Z"/>
      <path d="M40 -250 C90 -285 150 -275 195 -232 C150 -258 95 -262 40 -250Z"/>
      <path d="M40 -250 C95 -255 145 -225 168 -170 C135 -218 92 -240 40 -250Z"/>
      <path d="M40 -250 C-10 -290 -75 -282 -118 -240 C-72 -264 -15 -266 40 -250Z"/>
      <path d="M40 -250 C-15 -258 -65 -228 -88 -172 C-55 -220 -10 -242 40 -250Z"/>
      <path d="M40 -250 C30 -300 50 -330 88 -345 C62 -318 52 -290 40 -250Z"/>
      <path d="M40 -250 C55 -298 95 -318 135 -318 C98 -304 66 -284 40 -250Z"/></g>`,
} satisfies Record<string, Shape>;

export type ShapeName = keyof typeof SHAPES;
