/**
 * Minimal typings for the Samsung Tizen web APIs used by Calm TV.
 * Reference: https://developer.samsung.com/smarttv/develop/api-references.html
 */

type TizenErrorCallback = (error: { name: string; message: string }) => void;

interface TizenApplicationInformation {
  id: string;
  name: string;
  iconPath: string;
  /** `false` for background services and hidden system apps. */
  show: boolean;
  packageId: string;
  version: string;
}

interface TizenApplicationContext {
  id: string;
  appId: string;
}

interface TizenVideoSourceInfo {
  type: 'TV' | 'AV' | 'SVIDEO' | 'COMP' | 'PC' | 'HDMI' | 'SCART' | 'DVI' | 'MEDIA';
  number: number;
}

interface TizenBluetoothDevice {
  name: string;
  isConnected: boolean;
}

type TizenMessageData = { key: string; value: unknown }[];

interface TizenMessagePortApi {
  requestLocalMessagePort(name: string): {
    addMessagePortListener(listener: (data: TizenMessageData) => void): number;
  };
  requestRemoteMessagePort(
    appId: string,
    name: string,
  ): { sendMessage(data: TizenMessageData): void };
}

interface TizenApi {
  application: {
    getAppsInfo(
      success: (apps: TizenApplicationInformation[]) => void,
      error?: TizenErrorCallback,
    ): void;
    getAppsContext(
      success: (contexts: TizenApplicationContext[]) => void,
      error?: TizenErrorCallback,
    ): void;
    launch(id: string, success?: () => void, error?: TizenErrorCallback): void;
    getCurrentApplication(): { appInfo: TizenApplicationInformation; hide(): void; exit(): void };
    /** One app, synchronously; only timed by the report build for now. */
    getAppInfo?(id: string): TizenApplicationInformation;
    /** Missing on older firmware: only checked for by the report build. */
    addAppStatusChangeListener?: unknown;
    getAppsUsageInfo?: unknown;
  };
  /** Messages between Calm TV and its Home watcher (docs/home-button.md). */
  messageport?: TizenMessagePortApi;
  /** Only used by the report build (needs the filesystem.read privilege). */
  filesystem?: {
    listDirectory(
      path: string,
      success: (names: string[]) => void,
      error?: TizenErrorCallback,
    ): void;
  };
  package: {
    setPackageInfoEventListener(listener: {
      oninstalled(info: unknown): void;
      onupdated(info: unknown): void;
      onuninstalled(id: string): void;
    }): void;
  };
  systeminfo: {
    getPropertyValue(
      property: 'VIDEOSOURCE',
      success: (value: {
        connected: TizenVideoSourceInfo[];
        disconnected: TizenVideoSourceInfo[];
      }) => void,
      error?: TizenErrorCallback,
    ): void;
    getCapability(key: string): unknown;
  };
  tvwindow: {
    setSource(
      source: TizenVideoSourceInfo,
      success: () => void,
      error?: TizenErrorCallback,
      type?: 'MAIN',
    ): void;
    show(
      success: () => void,
      error?: TizenErrorCallback,
      rectangle?: string[],
      type?: 'MAIN',
    ): void;
    hide(success: () => void, error?: TizenErrorCallback, type?: 'MAIN'): void;
  };
  tvinputdevice: {
    registerKey(name: string): void;
    unregisterKey(name: string): void;
  };
  bluetooth: {
    getDefaultAdapter(): {
      getKnownDevices(
        success: (devices: TizenBluetoothDevice[]) => void,
        error?: TizenErrorCallback,
      ): void;
    };
  };
}

interface WebApis {
  network: {
    /** 0 = disconnected, 1 = Wi-Fi, 2 = cellular, 3 = Ethernet. */
    getActiveConnectionType(): number;
    getWiFiSsid(): string;
    getWiFiSignalStrengthLevel(): number;
    getIp(): string;
  };
  productinfo: {
    getRealModel(): string;
    getFirmware(): string;
  };
  /** Only checked for by the report build. */
  appcommon?: unknown;
}

declare var tizen: TizenApi | undefined;
declare var webapis: WebApis | undefined;
