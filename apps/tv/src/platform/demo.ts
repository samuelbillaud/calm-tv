/**
 * Desktop browser platform: sample apps and inputs, so the interface can be developed, tested and
 * demonstrated without a TV. Tiles are drawn as plain coloured squares with the app name.
 */

import type { AppInfo, BluetoothDevice, InputSource, NetworkInfo, Platform } from './types.ts';

import { FACES } from './known-apps.ts';

const app = (id: string, name: string, face: AppInfo['face']): AppInfo => ({
  id,
  name,
  icon: null,
  face,
});

export const DEMO_APPS: readonly AppInfo[] = [
  app('demo.freetv', 'FreeTV', FACES.free),
  app('demo.youtube', 'YouTube', FACES.youtube),
  app('demo.netflix', 'Netflix', FACES.netflix),
  app('demo.primevideo', 'Prime Video', FACES.primeVideo),
  app('demo.tf1', 'TF1+', FACES.tf1),
  app('demo.francetv', 'france.tv', FACES.franceTv),
  app('demo.m6', 'M6+', FACES.m6),
  app('demo.browser', 'Internet', { background: '#2b5fd9', text: 'Web', fontSize: 36 }),
  app('demo.smartthings', 'SmartThings', {
    background: '#1f8f95',
    text: 'Smart',
    caption: 'THINGS',
    fontSize: 30,
  }),
  app('demo.media', 'Media', { background: '#5b3fc2', text: 'Media', fontSize: 28 }),
];

const DEMO_INPUTS: readonly InputSource[] = [
  { id: 'HDMI 1', kind: 'hdmi', connected: false },
  { id: 'HDMI 2', kind: 'hdmi', connected: true },
  { id: 'HDMI 3', kind: 'hdmi', connected: false },
  { id: 'TV', kind: 'tuner', connected: null },
];

const DEMO_NETWORK: NetworkInfo = {
  type: 'wifi',
  ssid: 'Freebox-7A3C2F',
  signal: 4,
  band: '5 GHz',
  ip: '192.168.1.42',
};

const DEMO_BLUETOOTH: readonly BluetoothDevice[] = [
  { name: 'Soundbar', connected: true },
  { name: 'Headphones', connected: false },
];

export function createDemoPlatform(): Platform {
  return {
    isTV: false,
    init() {},
    listApps: async () => DEMO_APPS.slice(),
    appsById: (ids) =>
      ids
        .map((id) => DEMO_APPS.find((demo) => demo.id === id))
        .filter((demo) => demo !== undefined),
    launchApp: async () => {},
    followApps: () => {},
    listInputs: async () => DEMO_INPUTS.slice(),
    switchToInput: async () => {},
    leaveInput() {},
    network: () => ({ ...DEMO_NETWORK }),
    bluetoothDevices: async () => DEMO_BLUETOOTH.slice(),
    openSystem: async () => true,
    systemInfo: () => ({
      platform: `Browser · ${navigator.userAgent.match(/Chrome\/[\d.]+/)?.[0] ?? 'unknown'}`,
      model: null,
      firmware: null,
    }),
    onAppsChanged() {},
    onResume() {},
  };
}
