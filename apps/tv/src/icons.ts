/**
 * The interface icons of the TV app, from the workspace's shared Lucide copy (packages/icons).
 */

import {
  arrowDown,
  arrowLeft,
  arrowRight,
  arrowUp,
  bluetooth,
  check,
  chevronLeft,
  chevronRight,
  minus,
  monitor,
  plus,
  settings,
  wifi,
} from '@calm-tv/icons';

export const ICONS = {
  wifi,
  bluetooth,
  monitor,
  settings,
  plus,
  minus,
  check,
  chevronLeft,
  chevronRight,
} as const;

/** The arrow keys of the remote, for the hints written in `i18n.ts` (`{left}`, `{right}`…). */
export const KEY_ICONS = {
  left: arrowLeft,
  right: arrowRight,
  up: arrowUp,
  down: arrowDown,
} as const;
