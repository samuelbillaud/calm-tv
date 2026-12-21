/**
 * Samsung TV platform (Tizen web APIs).
 *
 * Status of each integration on a real TV is tracked in docs/tv-setup.md. The ones marked
 * "to verify" are written against the public documentation and fail gracefully if unsupported.
 */

import type {
  AppInfo,
  BluetoothDevice,
  InputSource,
  NetworkInfo,
  Platform,
  SystemTarget,
} from './types.ts';

import { SAMSUNG_APPS } from '../config.ts';
import { isUserApp, shortName } from '../lib/apps.ts';
import {
  type WatcherMessage,
  encodeMessage,
  WATCHER_APP_ID,
  WATCHER_PORT,
} from '../lib/home-watcher.ts';
import { KNOWN_APPS, smartHubIcon } from './known-apps.ts';

/** Turns a callback-style Tizen call into a promise. */
export const call = <T>(
  fn: (success: (value: T) => void, error: (e: { message: string }) => void) => void,
): Promise<T> =>
  new Promise((resolve, reject) => {
    try {
      fn(resolve, (e) => reject(new Error(e.message)));
    } catch (e) {
      reject(e instanceof Error ? e : new Error(String(e)));
    }
  });

/** Calls a synchronous Product API, returning `null` if it is missing or throws. */
const safe = <T>(fn: () => T): NonNullable<T> | null => {
  try {
    return fn() ?? null;
  } catch {
    return null;
  }
};

function inputKind(source: TizenVideoSourceInfo): InputSource['kind'] {
  if (source.type === 'HDMI') {
    return 'hdmi';
  }

  return source.type === 'TV' ? 'tuner' : 'other';
}

const FULL_SCREEN = ['0px', '0px', '1920px', '1080px'];

function toAppInfo(info: TizenApplicationInformation): AppInfo {
  const known = KNOWN_APPS[info.id];

  return {
    id: info.id,
    name: known?.name ?? shortName(info.name),
    icon: __APP_ICONS__[info.id] ?? (known ? smartHubIcon(known.storeId) : info.iconPath || null),
    face: known?.face,
  };
}

export function createTizenPlatform(api: TizenApi): Platform {
  const ownId = safe(() => api.application.getCurrentApplication().appInfo.id);
  const sources = new Map<string, TizenVideoSourceInfo>();
  // Tells the Home watcher, when it is installed (docs/home-button.md); without it, nothing happens.
  const tell = (message: WatcherMessage) =>
    safe(() =>
      api.messageport
        ?.requestRemoteMessagePort(WATCHER_APP_ID, WATCHER_PORT)
        .sendMessage(encodeMessage(message)),
    );

  return {
    isTV: true,

    init() {
      // Arrows, Enter and Back are delivered to web apps without registration.
    },

    async listApps({ includeHidden = false } = {}) {
      const apps = await call<TizenApplicationInformation[]>((ok, ko) =>
        api.application.getAppsInfo(ok, ko),
      );

      const list = apps
        .filter((info) => (includeHidden || isUserApp(info)) && info.id !== ownId)
        .map(toAppInfo);

      // A statement, not `toSorted()`: that one needs Chrome 110, the TV runs Chromium 94.
      list.sort((a, b) => a.name.localeCompare(b.name));

      return list;
    },

    // 2 to 3 ms per app on a 2023 TV, synchronous: only for the few apps of the home row.
    appsById: (ids) =>
      ids.flatMap((id) => {
        const info = safe(() => api.application.getAppInfo?.(id));

        return info && isUserApp(info) && info.id !== ownId ? [toAppInfo(info)] : [];
      }),

    launchApp(app) {
      tell({ type: 'away', away: { reason: 'app', appId: app.id, name: app.name } });

      return call<void>((ok, ko) => api.application.launch(app.id, () => ok(), ko));
    },

    followApps(apps) {
      tell({ type: 'known', apps: apps.map(({ id, name }) => ({ id, name })) });
    },

    // To verify on the TV: reading the inputs needs the `tv.inputdevice`/`tv.window` privileges.
    async listInputs() {
      const value = await call<{
        connected: TizenVideoSourceInfo[];
        disconnected: TizenVideoSourceInfo[];
      }>((ok, ko) => api.systeminfo.getPropertyValue('VIDEOSOURCE', ok, ko)).catch(() => ({
        connected: [],
        disconnected: [],
      }));

      sources.clear();
      const toInput = (source: TizenVideoSourceInfo, connected: boolean): InputSource => {
        const id = source.type === 'TV' ? 'TV' : `${source.type} ${source.number}`;

        sources.set(id, source);

        return {
          id,
          kind: inputKind(source),
          connected,
        };
      };

      const inputs = [
        ...value.connected.map((s) => toInput(s, true)),
        ...value.disconnected.map((s) => toInput(s, false)),
      ];

      inputs.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));

      return inputs;
    },

    // To verify on the TV: shows the input full screen inside Calm TV, so Back/Home return to the launcher.
    async switchToInput(input) {
      const source = sources.get(input.id);

      if (!source) {
        throw new Error(`Unknown input ${input.id}`);
      }
      await call<void>((ok, ko) => api.tvwindow.setSource(source, () => ok(), ko, 'MAIN'));
      await call<void>((ok, ko) => api.tvwindow.show(() => ok(), ko, FULL_SCREEN, 'MAIN'));
    },

    leaveInput() {
      safe(() =>
        api.tvwindow.hide(
          () => {},
          () => {},
          'MAIN',
        ),
      );
    },

    network(): NetworkInfo {
      const net = typeof webapis === 'undefined' ? null : webapis.network;
      const type = safe(() => net?.getActiveConnectionType());

      if (type === 1) {
        return {
          type: 'wifi',
          ssid: safe(() => net?.getWiFiSsid()) || null,
          signal: safe(() => net?.getWiFiSignalStrengthLevel()),
          band: null,
          ip: safe(() => net?.getIp()) || null,
        };
      }
      if (type === 3) {
        return {
          type: 'ethernet',
          ssid: null,
          signal: null,
          band: null,
          ip: safe(() => net?.getIp()) || null,
        };
      }

      return { type: 'none', ssid: null, signal: null, band: null, ip: null };
    },

    // To verify on the TV: the Bluetooth API may not be exposed to web apps.
    async bluetoothDevices() {
      const devices = await call<TizenBluetoothDevice[]>((ok, ko) =>
        api.bluetooth.getDefaultAdapter().getKnownDevices(ok, ko),
      ).catch(() => []);

      return devices.map((d): BluetoothDevice => ({ name: d.name, connected: d.isConnected }));
    },

    async openSystem(target: SystemTarget) {
      const id =
        SAMSUNG_APPS[target] ??
        (['picture', 'sound', 'network', 'bluetooth'].includes(target)
          ? SAMSUNG_APPS.settings
          : null);

      if (!id) {
        return false;
      }
      tell({ type: 'away', away: { reason: 'samsung' } });
      await call<void>((ok, ko) => api.application.launch(id, () => ok(), ko));

      return true;
    },

    systemInfo() {
      const info = typeof webapis === 'undefined' ? null : webapis.productinfo;
      const version = safe(() =>
        api.systeminfo.getCapability('http://tizen.org/feature/platform.version'),
      );

      return {
        platform: `Tizen ${typeof version === 'string' ? version : '?'}`,
        model: safe(() => info?.getRealModel()) || null,
        firmware: safe(() => info?.getFirmware()) || null,
      };
    },

    onAppsChanged(callback) {
      safe(() =>
        api.package.setPackageInfoEventListener({
          oninstalled: callback,
          onupdated: callback,
          onuninstalled: callback,
        }),
      );
    },

    onResume(callback) {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          callback();
        }
      });
    },
  };
}
