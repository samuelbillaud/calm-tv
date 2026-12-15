/**
 * Mounts Calm TV in the Vitest browser page: the real index.html markup and styles,
 * the demo platform, a fixed clock and in-memory preferences.
 */

import type { Metrics } from '../../src/metrics.ts';
import type { RecordedError } from '../../src/safety.ts';

import markup from '../../index.html?raw';
import { type CalmTv, startApp } from '../../src/app.ts';
import { requireElement } from '../../src/lib/assert.ts';
import { createDemoPlatform } from '../../src/platform/demo.ts';
import { STORAGE_KEY } from '../../src/prefs.ts';

import '../../src/styles/base.css';
import '../../src/styles/sky.css';
import '../../src/styles/home.css';
import '../../src/styles/overlays.css';
import '../../src/styles/motion.css';

class MemoryStorage implements Storage {
  #items = new Map<string, string>();
  get length() {
    return this.#items.size;
  }
  clear() {
    this.#items.clear();
  }
  getItem(key: string) {
    return this.#items.get(key) ?? null;
  }
  key(index: number) {
    return [...this.#items.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.#items.delete(key);
  }
  setItem(key: string, value: string) {
    this.#items.set(key, String(value));
  }
}

/** Deterministic Math.random replacement, so stars and snowflakes are always in the same place. */
function seededRandom(seed = 42): () => number {
  let state = seed;

  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;

    return state / 4_294_967_296;
  };
}

export interface Mounted {
  app: CalmTv;
  storage: Storage;
  /** Stored preferences, as saved by the app. */
  saved: () => Record<string, unknown>;
}

let current: CalmTv | null = null;

export async function mount({
  time,
  prefs = {},
  metrics,
  errors,
}: {
  time: string;
  prefs?: Record<string, unknown>;
  metrics?: Metrics;
  errors?: () => readonly RecordedError[];
}): Promise<Mounted> {
  current?.destroy();
  const doc = new DOMParser().parseFromString(markup, 'text/html');

  doc.querySelectorAll('script').forEach((script) => script.remove());
  document.body.innerHTML = doc.body.innerHTML;

  Math.random = seededRandom();
  const storage = new MemoryStorage();

  storage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  const now = Date.parse(time);
  const app = await startApp({
    platform: createDemoPlatform(),
    version: 'test',
    now: () => now,
    motion: false,
    language: 'en',
    storage,
    metrics,
    errors,
  });

  await app.ready;
  current = app;

  return {
    app,
    storage,
    saved: () => JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown>,
  };
}

export const $ = (selector: string): HTMLElement => requireElement(selector);
export const $$ = (selector: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(selector),
];
export const focusedApp = (): string | undefined =>
  $('#row .cell.focused')?.dataset.id ?? $('#row .cell.focused')?.dataset.kind;
export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The open popover, if any (not `$`: it throws when nothing matches, and popovers close). */
export const openPopover = () =>
  document.querySelector<HTMLElement>('[data-popover]:not(.closing)')?.dataset.popover;
