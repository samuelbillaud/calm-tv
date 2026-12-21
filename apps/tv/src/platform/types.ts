/**
 * Everything Calm TV needs from the device. Two implementations:
 *   - tizen.ts   on a Samsung TV (Tizen web APIs)
 *   - demo.ts    in a desktop browser, with sample data (development, tests, online demo)
 */

import type { SAMSUNG_APPS } from '../config.ts';

/** How a tile looks when the app has no icon (always the case in the demo). */
export interface TileFace {
  background: string;
  text: string;
  /** Small text under `text`, e.g. "VIDEO". */
  caption?: string;
  fontSize: number;
  color?: string;
}

export interface AppInfo {
  id: string;
  name: string;
  /** Icon URL, or `null` to draw a `face` (or a plain tile with the app name). */
  icon: string | null;
  face?: TileFace;
}

export interface InputSource {
  /** Stable identifier, e.g. "HDMI 2". */
  id: string;
  kind: 'hdmi' | 'tuner' | 'other';
  /** Whether a device is plugged in (when the TV reports it). */
  connected: boolean | null;
}

export interface NetworkInfo {
  type: 'wifi' | 'ethernet' | 'none';
  ssid: string | null;
  /** Wi-Fi signal, 0 → 5 bars. */
  signal: number | null;
  band: string | null;
  ip: string | null;
}

export interface BluetoothDevice {
  name: string;
  connected: boolean;
}

export interface SystemInfo {
  platform: string;
  model: string | null;
  firmware: string | null;
}

/** Samsung screens that can be opened from Calm TV (IDs configured in src/config.ts). */
export type SystemTarget = keyof typeof SAMSUNG_APPS;

export interface Platform {
  readonly isTV: boolean;
  /** Registers the remote keys Calm TV handles itself. */
  init(): void;
  /** Installed apps, sorted by name. Hidden system apps only with `includeHidden` (diagnostics). */
  listApps(options?: { includeHidden?: boolean }): Promise<AppInfo[]>;
  /**
   * These apps only, at once, in this order; those that are not installed (or not the user's) are
   * left out. Reading a few apps is quick, where the whole list takes the TV most of a second.
   */
  appsById(ids: readonly string[]): AppInfo[];
  /** Starts an app. On the TV, our page goes to the background until the user comes back home. */
  launchApp(app: AppInfo): Promise<void>;
  /** The apps of the home row: the Home watcher leaves them alone on screen (docs/home-button.md). */
  followApps(apps: readonly AppInfo[]): void;
  listInputs(): Promise<InputSource[]>;
  switchToInput(input: InputSource): Promise<void>;
  /** Leaves an input shown by `switchToInput` (Back or Home pressed). */
  leaveInput(): void;
  network(): NetworkInfo;
  bluetoothDevices(): Promise<BluetoothDevice[]>;
  /** Opens a Samsung screen. Resolves `false` when its app ID is not configured. */
  openSystem(target: SystemTarget): Promise<boolean>;
  systemInfo(): SystemInfo;
  /** Called when apps are installed or removed. */
  onAppsChanged(callback: () => void): void;
  /** Called when Calm TV comes back to the foreground (Home button, app closed…). */
  onResume(callback: () => void): void;
}
