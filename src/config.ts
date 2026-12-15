/**
 * User-facing configuration. This is the file to edit when you fork Calm TV.
 */

export interface Location {
  /** Latitude in degrees (north is positive). */
  lat: number;
  /** Longitude in degrees (east is positive). */
  lng: number;
}

/** Where you live: drives the real position of the sun and the moon. Default: Paris. */
export const LOCATION: Location = { lat: 48.8566, lng: 2.3522 };

/**
 * Apps pinned to the home screen on first launch, matched by name against the apps installed
 * on the TV (case-insensitive, partial match). Once the user reorders them, their choice is kept.
 */
export const DEFAULT_FAVORITES: readonly string[] = ['FreeTV', 'YouTube', 'Netflix', 'Prime Video'];

/** Maximum number of apps on the home screen (plus the "All apps" tile). */
export const MAX_FAVORITES = 7;

/**
 * Samsung system apps opened from the popovers and the Launchpad.
 * Their IDs are not documented and may differ between models: open
 * Settings › Customise home screen › About & diagnostics on your TV to find them
 * (see docs/tv-setup.md). Leave `null` to show a hint instead.
 */
export const SAMSUNG_APPS: Record<
  'settings' | 'picture' | 'sound' | 'network' | 'bluetooth' | 'store' | 'smartHub',
  string | null
> = {
  settings: null, // full Samsung settings
  picture: null, // picture settings (falls back to `settings`)
  sound: null, // sound settings (falls back to `settings`)
  network: null, // network settings (falls back to `settings`)
  bluetooth: null, // Bluetooth settings (falls back to `settings`)
  store: null, // Samsung Apps store
  smartHub: null, // original Samsung home screen
};

/**
 * Optional custom icons, keyed by app ID. Takes precedence over the icon shipped with the app.
 * Put the files in `public/app-icons/`. Example: `{ 'org.tizen.netflix-app': 'app-icons/netflix.png' }`
 */
export const CUSTOM_ICONS: Readonly<Record<string, string>> = {};

/** Friendly names for the inputs you use, keyed by the name the TV gives them. */
export const INPUT_NAMES: Readonly<Record<string, string>> = {
  'HDMI 2': 'Switch',
};
