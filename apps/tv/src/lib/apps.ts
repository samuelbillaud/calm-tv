/**
 * Which of the apps installed on the TV are the user's apps, and not parts of the system.
 *
 * `tizen.application.getAppsInfo()` returns every app of the TV, several hundred on a 2023 model, and
 * many system parts (watchers, services, settings pages…) report `show: true` too. What tells them
 * apart is the package: an app from the Samsung store has a package ID of exactly ten letters and
 * digits (Tizen's rule for store apps, e.g. `9Ur5IzDKqV` for YouTube). Samsung's own preinstalled
 * apps don't, so the ones people use are listed by ID, and so are the few Samsung pages that are
 * installed like store apps. Checked against the 488 apps of a 2023 TV (Tizen 9).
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

/** Samsung's own pages that are installed like store apps. */
export const SYSTEM_STORE_APPS: ReadonlySet<string> = new Set([
  '25emanual2.emanual', // User Guide
  'w2VwCK465D.OTApp', // Samsung TV Plus Privacy Settings
]);

const STORE_PACKAGE = /^[A-Za-z0-9]{10}$/;

export interface InstalledApp {
  id: string;
  packageId: string;
  show: boolean;
}

export function isUserApp(app: InstalledApp): boolean {
  if (!app.show || SYSTEM_STORE_APPS.has(app.id)) {
    return false;
  }

  return STORE_PACKAGE.test(app.packageId) || PRELOADED_APPS.has(app.id);
}

/** Image files that can be an app's icon. */
const ICON_FILE = /^(.+)\.(png|jpe?g|webp|svg)$/i;

/**
 * Your own icons, from the files of `public/app-icons/` (not committed): each file is named after the
 * ID of its app, e.g. `org.tizen.netflix-app.png`. Returns their paths in the build, by app ID.
 */
export function iconsByAppId(files: readonly string[]): Record<string, string> {
  const icons: Record<string, string> = {};

  for (const file of files) {
    const id = ICON_FILE.exec(file)?.[1];
    const path = `app-icons/${file}`;
    const other = id === undefined ? undefined : icons[id];

    // Two images for one app: the first by name wins, whatever order the folder lists them in.
    if (id && !file.startsWith('.') && (other === undefined || path < other)) {
      icons[id] = path;
    }
  }

  return icons;
}

/** What separates an app's name from its tagline in store names ("Spotify - Music and Podcasts"). */
const TAGLINE = /\s+[-–—:|]\s+/;

/** The name to show for an app Calm TV does not know: its store name, without the tagline. */
export function shortName(name: string): string {
  const short = name.split(TAGLINE)[0]?.trim() ?? '';

  return short === '' ? name.trim() : short;
}
