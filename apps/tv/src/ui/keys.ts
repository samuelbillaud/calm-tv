/**
 * Remote control and keyboard keys → actions.
 */

import type { Direction } from './navigation.ts';

export type Action = Direction | 'enter' | 'back';

/** Samsung remote "Return" key. */
export const KEY_BACK = 10009;

export function actionOf(event: KeyboardEvent): Action | null {
  switch (event.key) {
    case 'ArrowUp':
      return 'up';
    case 'ArrowDown':
      return 'down';
    case 'ArrowLeft':
      return 'left';
    case 'ArrowRight':
      return 'right';
    case 'Enter':
    case ' ':
      return 'enter';
    case 'Escape':
    case 'Backspace':
    case 'XF86Back':
      return 'back';
  }

  return event.keyCode === KEY_BACK ? 'back' : null;
}

/** OK held this long enters the reorder mode. */
export const LONG_PRESS_MS = 600;
