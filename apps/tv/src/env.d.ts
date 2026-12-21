/** Version from package.json, injected at build time (see vite.config.ts). */
declare const __APP_VERSION__: string;

/** Your own icons from `public/app-icons/`, by app ID (see `iconsByAppId`). */
declare const __APP_ICONS__: Readonly<Record<string, string>>;

interface ImportMetaEnv {
  /** Set by `pnpm tv:report` only: where a report build sends its report. */
  readonly VITE_REPORT_URL?: string;
  /** `boot` with `pnpm tv:report boot`: only the intro's runs. */
  readonly VITE_REPORT_ONLY?: string;
}
/** Home watcher builds only: the trial logs what it would do, and never launches anything. */
declare const __WATCHER_TRIAL__: boolean;
