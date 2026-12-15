/// <reference types="vite/client" />

/** Version from package.json, injected at build time (see vite.config.ts). */
declare const __APP_VERSION__: string;

/** Your own icons from `public/app-icons/`, by app ID (see `iconsByAppId`). */
declare const __APP_ICONS__: Readonly<Record<string, string>>;
