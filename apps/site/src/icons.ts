/**
 * The website's icons, from the workspace's shared Lucide copy (packages/icons), as the TV app's.
 */

import { github, moon, sun, sunMoon } from '@calm-tv/icons';

export const ICONS = { sun, moon, sunMoon, github } as const;

export type IconName = keyof typeof ICONS;
