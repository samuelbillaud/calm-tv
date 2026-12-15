/**
 * Key hints: the bars that say which keys do what (reorder mode, the desktop demo). Each hint is
 * data, its keys and its label; the label is plain text in `i18n.ts`, the arrows are Lucide icons.
 */

import type { MessageKey } from '../i18n.ts';
import type { Direction } from './navigation.ts';

import { t, tNodes } from '../i18n.ts';
import { KEY_ICONS } from '../icons.ts';

/** A key: an arrow, drawn as an icon, or a key named in `i18n.ts`. */
export type HintKey = Direction | 'ok' | 'longOk' | 'back' | 'enter' | 'esc' | 't' | 'p';

export interface Hint {
  keys: readonly HintKey[];
  label: MessageKey;
}

const KEY_NAMES = {
  ok: 'keyOk',
  longOk: 'keyLongOk',
  back: 'keyBack',
  enter: 'keyEnter',
  esc: 'keyEsc',
  t: 'keyT',
  p: 'keyP',
} as const satisfies Record<Exclude<HintKey, Direction>, MessageKey>;

export const HINTS = {
  editHome: [
    { keys: ['ok'], label: 'hintPickUp' },
    { keys: ['left', 'right'], label: 'hintMove' },
    { keys: ['down'], label: 'hintRemove' },
    { keys: ['back'], label: 'hintDone' },
  ],
  editLaunchpad: [
    { keys: ['ok'], label: 'hintToggle' },
    { keys: ['back'], label: 'hintDone' },
  ],
  demo: [
    { keys: ['left', 'right', 'up', 'down'], label: 'hintNavigate' },
    { keys: ['enter'], label: 'hintOpen' },
    { keys: ['longOk'], label: 'hintOrganise' },
    { keys: ['esc'], label: 'hintBack' },
    { keys: ['t'], label: 'hintFastForward' },
    { keys: ['p'], label: 'hintLandscape' },
  ],
} as const satisfies Record<string, readonly Hint[]>;

function keyElement(key: HintKey): HTMLElement {
  const element = document.createElement('b');

  if (key in KEY_ICONS) {
    // Our own Lucide icons: constant SVG, never text from elsewhere.
    element.innerHTML = KEY_ICONS[key as Direction];
  } else {
    element.textContent = t(KEY_NAMES[key as Exclude<HintKey, Direction>]);
  }

  return element;
}

/** Shows `hints` in `container`: for each, its keys, then its label. */
export function renderHints(container: HTMLElement, hints: readonly Hint[]): void {
  container.replaceChildren(
    ...hints.map((hint) => {
      const element = document.createElement('span');

      element.append(...hint.keys.map(keyElement), t(hint.label));

      return element;
    }),
  );
}

/** "Press Esc to go back home", with the key drawn as a key (desktop demo, after a launch). */
export function backHint(): DocumentFragment {
  const key = document.createElement('kbd');

  key.textContent = t('keyEsc');

  return tNodes('backHint', { key });
}
