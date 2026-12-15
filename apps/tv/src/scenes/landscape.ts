/**
 * Builds the landscapes in the #land SVG and switches between them.
 */

import { defined, requireElement } from '../lib/assert.ts';
import { type SceneElement, type SceneId, SCENE_IDS, SCENES } from './catalog.ts';
import { SHAPES } from './shapes.ts';

/** One gradient per layer depth; the sky renderer sets their colours. */
const DEFS = `<defs>
  ${[1, 2, 3, 4].map((n) => `<linearGradient id="layer-${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0"/><stop offset="1"/></linearGradient>`).join('')}
  <radialGradient id="fire-glow">
    <stop offset="0" stop-color="#ffb35c" stop-opacity=".55"/>
    <stop offset=".5" stop-color="#ff8a3d" stop-opacity=".18"/>
    <stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/>
  </radialGradient>
</defs>`;

function elementMarkup(element: SceneElement): string {
  switch (element.kind) {
    case 'layer':
      return `<path class="ground" fill="url(#layer-${element.layer})" d="${element.d}"/>`;
    case 'silhouettes':
      return `<g class="silhouettes" data-layer="${element.layer}" data-on="${element.on}"></g>`;
    case 'snow':
      return `<g class="snow">${element.paths.map((d) => `<path d="${d}"/>`).join('')}</g>`;
    case 'shimmer':
      return `<g class="shimmer">${shimmerMarkup(element.y0, element.y1)}</g>`;
    case 'foam':
      return `<path class="foam" fill="none" stroke-width="3" stroke-linecap="round" d="${element.d}"/>`;
  }
}

/** Horizontal strokes widening towards the foreground: a reflection on the water. */
function shimmerMarkup(y0: number, y1: number): string {
  let markup = '';

  for (let i = 0; i < 11; i++) {
    const y = y0 + ((y1 - y0) * i) / 10;
    const width = 26 + i * 13;
    const jitter = (i % 2 ? 1 : -1) * i * 2.2;

    markup += `<rect x="${jitter - width / 2}" y="${y}" width="${width}" height="${2.5 + i * 0.25}" rx="1.5"/>`;
  }

  return markup;
}

/** Points sampled along a ground layer's outline, below the bottom edge left out. */
const RIDGE_SAMPLES = 400;

function sampleRidge(path: SVGPathElement): DOMPoint[] {
  const length = path.getTotalLength();
  const points: DOMPoint[] = [];

  // `getPointAtLength` walks the path from its start: costly, so each ground is sampled only once.
  for (let i = 0; i <= RIDGE_SAMPLES; i++) {
    const point = path.getPointAtLength((length * i) / RIDGE_SAMPLES);

    if (point.y < 1070) {
      points.push(point);
    }
  }

  return points;
}

/** Height of a ridge at abscissa `x`: the sampled point closest to it. */
function ridgeY(ridge: readonly DOMPoint[], x: number): number {
  let best: DOMPoint | null = null;

  for (const point of ridge) {
    if (!best || Math.abs(point.x - x) < Math.abs(best.x - x)) {
      best = point;
    }
  }

  return best ? best.y : 800;
}

/** Ground layer a group of silhouettes stands on: the next one (`on: 'next'`) or the previous one. */
function groundOf(group: Element): SVGPathElement | null {
  const forward = (group as SVGGElement).dataset.on === 'next';
  let node = forward ? group.nextElementSibling : group.previousElementSibling;

  while (node && !node.classList.contains('ground')) {
    node = forward ? node.nextElementSibling : node.previousElementSibling;
  }

  return node as SVGPathElement | null;
}

export interface Landscape {
  readonly current: SceneId;
  /** The SVG group of the visible landscape. */
  readonly group: SVGGElement;
  show(id: SceneId): void;
}

export function createLandscape(
  svg: SVGSVGElement,
  snowfall: HTMLElement,
  initial: SceneId,
): Landscape {
  svg.innerHTML =
    DEFS +
    SCENE_IDS.map(
      (id) =>
        `<g id="scene-${id}" class="scene">${SCENES[id].elements.map(elementMarkup).join('')}</g>`,
    ).join('');

  // Silhouettes stand on the ridge of a ground layer, which is measured in the DOM. Only the scene
  // being shown needs them: each scene is measured the first time it appears.
  const placed = new Set<SceneId>();
  const placeSilhouettes = (id: SceneId) => {
    const groups = svg.querySelectorAll<SVGGElement>(`#scene-${id} .silhouettes`);
    const specs = SCENES[id].elements.filter((e) => e.kind === 'silhouettes');
    const ridges = new Map<SVGPathElement, DOMPoint[]>();

    groups.forEach((group, i) => {
      const spec = specs[i];
      const ground = groundOf(group);

      if (!spec || !ground) {
        return;
      }
      const ridge = ridges.get(ground) ?? sampleRidge(ground);
      const sink = spec.on === 'next' ? 16 : 3; // 'next': the foot hides behind the next layer

      ridges.set(ground, ridge);
      group.innerHTML = spec.items
        .map(([shape, x, k]) => SHAPES[shape](x, ridgeY(ridge, x) + sink, k))
        .join('');
    });
    placed.add(id);
  };

  snowfall.innerHTML = flakesMarkup(70);

  const groups = new Map(
    SCENE_IDS.map((id) => [id, requireElement<SVGGElement>(`#scene-${id}`, svg)]),
  );
  let current = initial;

  const landscape: Landscape = {
    get current() {
      return current;
    },
    get group() {
      return defined(groups.get(current), `scene ${current}`);
    },
    show(id) {
      current = id;
      groups.forEach((group, groupId) => {
        group.style.display = groupId === id ? '' : 'none';
      });
      snowfall.style.display = SCENES[id].snowfall ? 'block' : 'none';
      if (!placed.has(id)) {
        placeSilhouettes(id);
      }
    },
  };

  landscape.show(initial);

  return landscape;
}

function flakesMarkup(count: number): string {
  let markup = '';

  for (let i = 0; i < count; i++) {
    const size = (2 + Math.random() * 4).toFixed(1);
    const duration = (9 + Math.random() * 9).toFixed(1);

    markup += `<span class="flake" style="left:${(Math.random() * 100).toFixed(1)}%;width:${size}px;height:${size}px;opacity:${(0.45 + Math.random() * 0.5).toFixed(2)};--dx:${(Math.random() * 120 - 60).toFixed(0)}px;animation-duration:${duration}s;animation-delay:-${(Math.random() * Number(duration)).toFixed(1)}s"></span>`;
  }

  return markup;
}
