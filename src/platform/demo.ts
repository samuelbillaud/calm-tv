/**
 * Desktop browser platform: sample apps and inputs, so the interface can be developed, tested and
 * demonstrated without a TV. Tiles are drawn as plain coloured squares with the app name.
 */

import type { AppInfo, BluetoothDevice, InputSource, NetworkInfo, Platform } from './types.ts';

const app = (id: string, name: string, face: AppInfo['face']): AppInfo => ({
  id,
  name,
  icon: null,
  face,
});

export const DEMO_APPS: readonly AppInfo[] = [
  app('demo.freetv', 'FreeTV', { background: '#cd1f27', text: 'free', fontSize: 50 }),
  app('demo.youtube', 'YouTube', {
    background: '#f2f2f2',
    text: 'YouTube',
    fontSize: 28,
    color: '#e3121f',
  }),
  app('demo.netflix', 'Netflix', { background: '#0b0b0b', text: 'Netflix', fontSize: 30 }),
  app('demo.primevideo', 'Prime Video', {
    background: '#0f1b2d',
    text: 'prime',
    caption: 'VIDEO',
    fontSize: 36,
  }),
  app('demo.tf1', 'TF1+', {
    background: 'linear-gradient(135deg, #2a74ff, #0a3fb8)',
    text: 'TF1+',
    fontSize: 42,
  }),
  app('demo.francetv', 'france.tv', { background: '#1b2556', text: 'france.tv', fontSize: 26 }),
  app('demo.m6', 'M6+', {
    background: 'linear-gradient(135deg, #8a4dff, #e04fa0)',
    text: 'M6+',
    fontSize: 44,
  }),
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
    launchApp: async () => {},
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
