/**
 * Paints the sky, the sun, the moon and the landscape colours for a given time.
 */

import type { Location } from '../config.ts';
import type { FrostScene } from '../lib/frost.ts';

import { itemAt } from '../lib/assert.ts';
import { type SceneId, SCENES } from '../scenes/catalog.ts';
import { type Box, altitudeMap, azimuthToX } from './arc.ts';
import {
  type Horizontal,
  dailyPath,
  moonIllumination,
  moonPosition,
  sunPosition,
} from './astronomy.ts';
import { type Hex, layerColor, mix, skyAt } from './palette.ts';

const SUN_SIZE = 130;
const MOON_SIZE = 96;

export interface SkyOptions {
  /** `false` = always daylight. */
  realSky: boolean;
  exactHeight: boolean;
  /** Area the sun and moon must avoid (clock and date), or `null`. */
  textBox: Box | null;
}

export interface SkyRenderer {
  render(t: number, scene: SceneId, group: SVGGElement, options: SkyOptions): void;
  /** Star visibility at the last render (0 = day, 1 = night). */
  readonly starLevel: number;
  /** What was painted last, for the frosted background of the panels (null before the first paint). */
  readonly scene: FrostScene | null;
  /** Forgets the cached daily arcs (call when the clock layout changes). */
  invalidate(): void;
}

const byId = <T extends Element = HTMLElement>(id: string): T => {
  const el = document.getElementById(id);

  if (!el) {
    throw new Error(`#${id} is missing from index.html`);
  }

  return el as unknown as T;
};

export function createSkyRenderer(location: Location): SkyRenderer {
  const sky = byId('sky');
  const glow = byId('glow');
  const stars = byId('stars');
  const sun = byId('sun');
  const moon = byId('moon');
  const moonLit = byId<SVGPathElement>('moon-lit');
  const earthshine = byId<SVGCircleElement>('moon-earthshine');
  const halo = byId<SVGCircleElement>('moon-halo-disc');
  const gradientStops = [1, 2, 3, 4].map((n) => byId(`layer-${n}`).querySelectorAll('stop'));

  for (let i = 0; i < 70; i++) {
    const star = document.createElement('div');
    const size = `${1 + Math.random() * 2.2}px`;

    star.className = 'star';
    Object.assign(star.style, {
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 58}%`,
      opacity: String(0.25 + Math.random() * 0.75),
      width: size,
      height: size,
    });
    stars.appendChild(star);
  }

  const sunAt = (t: number): Horizontal => sunPosition(t, location);
  const moonAt = (t: number): Horizontal => moonPosition(t, location);

  // The arcs are computed once per day (and per layout), so the bodies never jump during the day.
  let cache: { key: string; sun: (alt: number) => number; moon: (alt: number) => number } | null =
    null;
  const arcs = (t: number, options: SkyOptions) => {
    const box = options.textBox;
    const key = `${new Date(t).toDateString()}|${options.exactHeight}|${box ? [box.l, box.r, box.t, box.b].map(Math.round).join(',') : '-'}`;

    if (cache?.key !== key) {
      cache = {
        key,
        sun: altitudeMap({
          path: dailyPath(sunAt, t),
          radius: SUN_SIZE / 2,
          exactHeight: options.exactHeight,
          textBox: box,
        }),
        moon: altitudeMap({
          path: dailyPath(moonAt, t),
          radius: MOON_SIZE / 2,
          exactHeight: options.exactHeight,
          textBox: box,
        }),
      };
    }

    return cache;
  };

  let starLevel = 0;
  let painted: FrostScene | null = null;

  return {
    get starLevel() {
      return starLevel;
    },
    get scene() {
      return painted;
    },
    invalidate() {
      cache = null;
    },
    render(t, sceneId, group, options) {
      const s = sunAt(t);
      const m = moonPosition(t, location);
      const map = arcs(t, options);
      const light = skyAt(options.realSky ? s.alt : Math.max(s.alt, 20), s.az < 0);
      const [top, middle, horizon] = light.sky;

      starLevel = light.stars;

      sky.style.background = `linear-gradient(180deg, ${top} 0%, ${middle} 36%, ${horizon} 60%, ${horizon} 100%)`;
      glow.style.background = `radial-gradient(70% 22% at 50% 58%, ${horizon}aa 0%, ${horizon}00 100%)`;
      stars.style.opacity = String(light.stars);

      // Landscape layers, then everything coloured after them.
      const colors = SCENES[sceneId].colors;
      const layers = ([0, 1, 2, 3] as const).map((i) => layerColor(colors, i, light));

      layers.forEach((colour, i) => {
        const stops = itemAt(gradientStops, i);

        stops[0]?.setAttribute('stop-color', colour);
        stops[1]?.setAttribute('stop-color', mix(colour, '#000000', 0.28));
      });
      paintDetails(group, layers, light.stars);

      // Sun
      const warm = Math.max(0, Math.min(1, (14 - s.alt) / 14));
      const sunX = azimuthToX(s.az) - SUN_SIZE / 2;
      const sunY = map.sun(s.alt) - SUN_SIZE / 2;

      sun.style.transform = `translate(${sunX}px, ${sunY}px)`;
      sun.style.opacity = s.alt > -3 ? '1' : '0';
      sun.style.background = `radial-gradient(circle, #fffbe8 0%, ${mix('#ffe08a', '#ff8a3d', warm)} 70%)`;
      sun.style.boxShadow = `0 0 140px 50px rgba(255, ${Math.round(220 - 80 * warm)}, ${Math.round(140 - 80 * warm)}, .45)`;

      // Moon: lit part drawn as a path (outer edge + elliptical terminator), plus a halo at night.
      const lit = moonIllumination(m.phase);
      const r = MOON_SIZE / 2;
      const rx = Math.abs(Math.cos(2 * Math.PI * m.phase)) * r;
      const waxing = m.phase < 0.5;
      const crescent = lit < 0.5;

      moonLit.setAttribute(
        'd',
        waxing
          ? `M0,${-r} A${r},${r} 0 0 1 0,${r} A${rx},${r} 0 0 ${crescent ? 0 : 1} 0,${-r}Z`
          : `M0,${-r} A${r},${r} 0 0 0 0,${r} A${rx},${r} 0 0 ${crescent ? 1 : 0} 0,${-r}Z`,
      );
      earthshine.setAttribute('opacity', (light.stars * 0.07).toFixed(2));
      halo.setAttribute('opacity', (light.stars * (0.55 + 0.45 * lit)).toFixed(2));
      const moonX = azimuthToX(m.az) - r;
      const moonY = map.moon(m.alt) - r;

      moon.style.transform = `translate(${moonX}px, ${moonY}px)`;
      // Paler in daylight, hidden below the horizon.
      const moonOpacity = s.alt > 2 ? '0.5' : '1';

      moon.style.opacity = m.alt > -3 ? moonOpacity : '0';
      painted = {
        sky: [top, middle, horizon],
        sun: {
          x: sunX + SUN_SIZE / 2,
          y: sunY + SUN_SIZE / 2,
          r: SUN_SIZE / 2,
          opacity: s.alt > -3 ? 1 : 0,
          colour: mix('#ffe08a', '#ff8a3d', warm),
        },
        moon: {
          x: moonX + r,
          y: moonY + r,
          r,
          opacity: m.alt > -3 ? Number(moonOpacity) * lit : 0,
        },
      };

      // Reflection on water under the brightest body.
      const sunUp = s.alt > -1;
      const moonUp = m.alt > 0 && !sunUp && lit > 0.08;

      group.querySelectorAll('.shimmer').forEach((el) => {
        if (!sunUp && !moonUp) {
          el.setAttribute('opacity', '0');

          return;
        }
        el.setAttribute('transform', `translate(${sunUp ? sunX + SUN_SIZE / 2 : moonX + r} 0)`);
        el.setAttribute('fill', sunUp ? mix('#fff3c4', '#ff9a4d', warm) : '#eef0ff');
        el.setAttribute('opacity', (sunUp ? 0.55 : 0.4 * lit).toFixed(2));
      });
    },
  };
}

/** Silhouettes, snow, lights and fires: their colours and glow follow the landscape and the night. */
function paintDetails(group: SVGGElement, layers: Hex[], night: number): void {
  group.querySelectorAll<SVGGElement>('.silhouettes').forEach((el) => {
    const colour = mix(layers[Number(el.dataset.layer) - 1] ?? '#000000', '#000000', 0.38);

    el.setAttribute('fill', colour);
    el.querySelectorAll('.stroked').forEach((stroked) => stroked.setAttribute('stroke', colour));
  });
  const set = (selector: string, attributes: Record<string, string>) =>
    group.querySelectorAll(selector).forEach((el) => {
      for (const [name, value] of Object.entries(attributes)) {
        el.setAttribute(name, value);
      }
    });

  set('.fireglow', { opacity: (0.25 + 0.75 * night).toFixed(2) });
  set('.xmas', { fill: mix('#2f6e4c', '#1b3a4a', night * 0.75) });
  set('.door', { opacity: (0.15 + 0.8 * night).toFixed(2) });
  set('.snow', {
    fill: mix(itemAt(layers, 0), '#ffffff', 0.55),
    opacity: (0.85 - 0.45 * night).toFixed(2),
  });
  set('.foam', {
    stroke: mix(itemAt(layers, 2), '#ffffff', 0.6),
    opacity: (0.55 - 0.3 * night).toFixed(2),
  });
  group.querySelectorAll<SVGElement>('.light').forEach((el) => {
    el.style.opacity = (0.45 + 0.55 * night).toFixed(2);
  });
}
