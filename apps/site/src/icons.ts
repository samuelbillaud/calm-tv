/**
 * The website's icons, from the workspace's shared Lucide copy (packages/icons), as the TV app's.
 */

import {
  github,
  moon,
  mountainSnow,
  sailboat,
  sun,
  sunMoon,
  sunset,
  tent,
  treePalm,
  treePine,
  wheat,
} from '@calm-tv/icons';

export const ICONS = {
  sun,
  moon,
  sunMoon,
  github,
  sunset,
  mountainSnow,
  treePalm,
  wheat,
  sailboat,
  tent,
  treePine,
} as const;

export type IconName = keyof typeof ICONS;
