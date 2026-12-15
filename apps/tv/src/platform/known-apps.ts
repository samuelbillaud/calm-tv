/**
 * Calm TV's own tiles and names for well-known apps: the brand's colour and its name, drawn by
 * Calm TV.
 *
 * On a real TV, the icons some apps ship are not usable on a tile: YouTube's is a black square with
 * its name, Prime Video's does not load at all (Q68C, Tizen 9). The same faces draw the demo's
 * sample apps, so the demo looks like the TV.
 */

import type { TileFace } from './types.ts';

export const FACES = {
  free: { background: '#cd1f27', text: 'free', fontSize: 50 },
  youtube: { background: '#f2f2f2', text: 'YouTube', fontSize: 28, color: '#e3121f' },
  netflix: { background: '#0b0b0b', text: 'Netflix', fontSize: 30 },
  primeVideo: { background: '#0f1b2d', text: 'prime', caption: 'VIDEO', fontSize: 36 },
  tf1: { background: 'linear-gradient(135deg, #2a74ff, #0a3fb8)', text: 'TF1+', fontSize: 42 },
  franceTv: { background: '#1b2556', text: 'france.tv', fontSize: 26 },
  m6: { background: 'linear-gradient(135deg, #8a4dff, #e04fa0)', text: 'M6+', fontSize: 44 },
  sixPlay: { background: 'linear-gradient(135deg, #8a4dff, #e04fa0)', text: '6play', fontSize: 34 },
  disneyPlus: { background: '#0c1a4b', text: 'Disney+', fontSize: 32 },
  canalPlus: { background: '#0b0b0b', text: 'CANAL+', fontSize: 30 },
  arte: { background: '#f15a24', text: 'ARTE', fontSize: 40 },
  spotify: { background: '#121212', text: 'Spotify', fontSize: 30, color: '#1ed760' },
  orangeTv: { background: '#ff7900', text: 'Orange', caption: 'TV', fontSize: 32 },
  appleTv: { background: '#0b0b0b', text: 'tv', fontSize: 48 },
} as const satisfies Record<string, TileFace>;

/** A well-known app: the short name Calm TV shows, and its face. */
export interface KnownApp {
  name: string;
  face: TileFace;
}

/**
 * Well-known apps, by their ID on Samsung TVs. Their store names are often long or a sub-brand
 * ("OQEE by Free", "TF1+ : Streaming, TV en Direct"): Calm TV shows the name people use.
 */
export const KNOWN_APPS: Readonly<Record<string, KnownApp>> = {
  'znCs95n93Q.OqeeTV': { name: 'Free', face: FACES.free },
  '9Ur5IzDKqV.TizenYouTube': { name: 'YouTube', face: FACES.youtube },
  'org.tizen.netflix-app': { name: 'Netflix', face: FACES.netflix },
  'org.tizen.primevideo': { name: 'Prime Video', face: FACES.primeVideo },
  'E0P3lRI4H7.MYTF1': { name: 'TF1+', face: FACES.tf1 },
  'QY16tZ64E3.francetv': { name: 'france.tv', face: FACES.franceTv },
  'Ol7HVEXtqh.6play': { name: '6play', face: FACES.sixPlay },
  'MCmYXNxgcu.DisneyPlus': { name: 'Disney+', face: FACES.disneyPlus },
  'QmpwflxWdt.CanalPlusLauncher': { name: 'CANAL+', face: FACES.canalPlus },
  'aLlph042JZ.arte': { name: 'ARTE', face: FACES.arte },
  'rJeHak5zRg.Spotify': { name: 'Spotify', face: FACES.spotify },
  'eG4XpSuhpX.OrangeTV': { name: 'Orange TV', face: FACES.orangeTv },
  'com.samsung.tv.aria-video': { name: 'Apple TV', face: FACES.appleTv },
};
