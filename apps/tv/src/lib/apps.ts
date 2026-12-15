/**
 * Which of the apps installed on the TV are the user's apps, and not parts of the system.
 *
 * `tizen.application.getAppsInfo()` returns every app of the TV, several hundred on a 2023 model, and
 * many system parts (watchers, services, settings pages…) report `show: true` too. What tells them
 * apart is the package: an app from the Samsung store has a package ID of exactly ten letters and
 * digits (Tizen's rule for store apps, e.g. `9Ur5IzDKqV` for YouTube). Samsung's own preinstalled
 * apps don't, so the ones people use are listed by ID.
 */

/** Preinstalled apps with a system package ID, as reported on Samsung TVs (2021 to 2025). */
export const PRELOADED_APPS: ReadonlySet<string> = new Set([
  'org.tizen.netflix-app', // Netflix
  'org.tizen.primevideo', // Prime Video
  'com.samsung.tv.aria-video', // Apple TV
  'org.tizen.apple.apple-music', // Apple Music
  'org.tizen.browser', // Internet
  'org.tizen.globoplayapp', // Globoplay
]);

const STORE_PACKAGE = /^[A-Za-z0-9]{10}$/;

export interface InstalledApp {
  id: string;
  packageId: string;
  show: boolean;
}

export function isUserApp(app: InstalledApp): boolean {
  return app.show && (STORE_PACKAGE.test(app.packageId) || PRELOADED_APPS.has(app.id));
}
