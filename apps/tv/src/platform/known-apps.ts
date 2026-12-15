/**
 * Well-known apps: the names people use, Smart Hub's tiles for them, and Calm TV's own faces.
 *
 * On a real TV, the icons some apps ship are not usable on a tile: YouTube's is a black square with
 * its name, Prime Video's does not load at all (Q68C, Tizen 9). Smart Hub's tiles, cached on the TV,
 * are used instead; the faces, drawn by Calm TV, are the fallback, and draw the demo's sample apps.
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
  disneyPlus: { background: '#0c1a4b', text: 'Disney+', fontSize: 32 },
  canalPlus: { background: '#0b0b0b', text: 'CANAL+', fontSize: 30 },
  arte: { background: '#f15a24', text: 'ARTE', fontSize: 40 },
  spotify: { background: '#121212', text: 'Spotify', fontSize: 30, color: '#1ed760' },
  orangeTv: { background: '#ff7900', text: 'Orange', caption: 'TV', fontSize: 32 },
  appleTv: { background: '#0b0b0b', text: 'tv', fontSize: 48 },
} as const satisfies Record<string, TileFace>;

/**
 * A well-known app: the short name Calm TV shows, its ID in the Samsung store, and the face Calm TV
 * draws when Smart Hub's own tile for it is missing.
 */
export interface KnownApp {
  name: string;
  storeId: string;
  face: TileFace;
}

/**
 * Well-known apps, by their ID on Samsung TVs. Their store names are often long or a sub-brand
 * ("OQEE by Free", "TF1+ : Streaming, TV en Direct"): Calm TV shows the name people use. Store IDs
 * were read on a 2023 TV (Tizen 9), from the local API.
 */
export const KNOWN_APPS: Readonly<Record<string, KnownApp>> = {
  'znCs95n93Q.OqeeTV': { name: 'Free', storeId: '3202103023185', face: FACES.free },
  '9Ur5IzDKqV.TizenYouTube': { name: 'YouTube', storeId: '111299001912', face: FACES.youtube },
  'org.tizen.netflix-app': { name: 'Netflix', storeId: '3201907018807', face: FACES.netflix },
  'org.tizen.primevideo': {
    name: 'Prime Video',
    storeId: '3201910019365',
    face: FACES.primeVideo,
  },
  'E0P3lRI4H7.MYTF1': { name: 'TF1+', storeId: '3202209028524', face: FACES.tf1 },
  'QY16tZ64E3.francetv': { name: 'france.tv', storeId: '3202103023232', face: FACES.franceTv },
  'Ol7HVEXtqh.6play': { name: 'M6+', storeId: '3202207027908', face: FACES.m6 },
  'MCmYXNxgcu.DisneyPlus': { name: 'Disney+', storeId: '3201901017640', face: FACES.disneyPlus },
  'QmpwflxWdt.CanalPlusLauncher': {
    name: 'CANAL+',
    storeId: '3202010022094',
    face: FACES.canalPlus,
  },
  'aLlph042JZ.arte': { name: 'ARTE', storeId: '3202011022316', face: FACES.arte },
  'rJeHak5zRg.Spotify': { name: 'Spotify', storeId: '3201606009684', face: FACES.spotify },
  'eG4XpSuhpX.OrangeTV': { name: 'Orange TV', storeId: '3202105023867', face: FACES.orangeTv },
  'com.samsung.tv.aria-video': {
    name: 'Apple TV',
    storeId: '3201807016597',
    face: FACES.appleTv,
  },
};

/**
 * Smart Hub's own tile for an app, which the TV keeps in a cache by store ID: the official artwork,
 * already on the TV, with no request to the internet.
 */
export function smartHubIcon(storeId: string): string {
  return `/opt/share/webappservice/apps_icon/all/${storeId}/304x304.png`;
}
