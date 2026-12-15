/**
 * User preferences, persisted in localStorage (which survives reboots on Tizen).
 * Every value is validated on load, so a corrupted or outdated entry falls back to its default.
 */

import { type SceneId, isSceneId } from './scenes/catalog.ts';

export const STORAGE_KEY = 'calm-tv:prefs';

export const ZOOM_STEPS = [110, 115, 120, 125, 130, 140, 150] as const;
export type ZoomStep = (typeof ZOOM_STEPS)[number];

export type FocusStyle = 'zoom' | 'ring';

export interface Prefs {
  /** App IDs on the home screen, in order; `null` = derive from `DEFAULT_FAVORITES`. */
  favorites: string[] | null;
  /** `'random'` = a different landscape every day. */
  scene: 'random' | SceneId;
  focusStyle: FocusStyle;
  /** Size of the focused tile in `zoom` mode, in %. */
  zoom: ZoomStep;
  /** Follow the real time of day (`false` = always daylight). */
  realSky: boolean;
  clockCentered: boolean;
  /** Show the name of the selected app in a tooltip above it. */
  appNames: boolean;
  meteors: boolean;
  /** Real angular height of the sun and moon (`false` = arc stretched to fill the sky). */
  exactHeight: boolean;
}

export const DEFAULT_PREFS: Readonly<Prefs> = {
  favorites: null,
  scene: 'random',
  focusStyle: 'zoom',
  zoom: 120,
  realSky: true,
  clockCentered: true,
  appNames: true,
  meteors: true,
  exactHeight: true,
};

const isBoolean = (v: unknown): v is boolean => typeof v === 'boolean';

const VALIDATORS: { [K in keyof Prefs]: (value: unknown) => value is Prefs[K] } = {
  favorites: (v): v is string[] | null =>
    v === null || (Array.isArray(v) && v.every((id) => typeof id === 'string')),
  scene: (v): v is Prefs['scene'] => v === 'random' || (typeof v === 'string' && isSceneId(v)),
  focusStyle: (v): v is FocusStyle => v === 'zoom' || v === 'ring',
  zoom: (v): v is ZoomStep => (ZOOM_STEPS as readonly unknown[]).includes(v),
  realSky: isBoolean,
  clockCentered: isBoolean,
  appNames: isBoolean,
  meteors: isBoolean,
  exactHeight: isBoolean,
};

/** Reads and validates stored preferences. Unknown or invalid entries are ignored. */
export function parsePrefs(json: string | null): Prefs {
  let stored: Record<string, unknown> = {};

  try {
    const parsed: unknown = JSON.parse(json ?? '{}');

    if (parsed && typeof parsed === 'object') {
      stored = parsed as Record<string, unknown>;
    }
  } catch {
    // corrupted entry: start from the defaults
  }
  const prefs: Prefs = { ...DEFAULT_PREFS };

  for (const key of Object.keys(DEFAULT_PREFS) as (keyof Prefs)[]) {
    const value = stored[key];

    if (VALIDATORS[key](value)) {
      (prefs as unknown as Record<string, unknown>)[key] = value;
    }
  }

  return prefs;
}

export function loadPrefs(storage: Storage | undefined = safeStorage()): Prefs {
  return parsePrefs(storage?.getItem(STORAGE_KEY) ?? null);
}

export function savePrefs(prefs: Prefs, storage: Storage | undefined = safeStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // storage full or unavailable: preferences simply won't persist
  }
}

function safeStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined; // access denied (e.g. sandboxed iframe)
  }
}
