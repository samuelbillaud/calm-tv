/**
 * Interface strings. French is used when the TV language is French, English otherwise.
 * To add a language, copy the `en` dictionary, translate the values and register it in `DICTIONARIES`.
 */

import type { SceneId } from './scenes/catalog.ts';

const fr = {
  locale: 'fr-FR',
  wifi: 'Wi-Fi',
  bluetooth: 'Bluetooth',
  sources: 'Sources',
  settings: 'Réglages',
  apps: 'Applis',
  allApps: 'Applications',
  allAppsTile: 'Toutes les applis',
  favorites: 'Favoris',
  otherApps: 'Autres applis',
  addApps: 'Ajouter',
  launchpadHint: "Appui long sur OK pour choisir les applis de l'accueil",

  connected: 'Connecté',
  disconnected: 'Déconnecté',
  notConnected: 'Non connecté',
  network: 'Réseau',
  signal: 'Signal',
  band: 'Bande',
  ipAddress: 'Adresse IP',
  networkSettings: 'Paramètres réseau',
  pairedDevices: 'Appareils associés',
  noDevices: 'Aucun appareil associé',
  bluetoothSettings: 'Paramètres Bluetooth',
  chooseInput: 'Choisis une entrée.',
  noInputs: 'Aucune entrée détectée',
  tuner: 'TV / Antenne',

  customizeHome: "Personnaliser l'accueil",
  picture: 'Image',
  sound: 'Son',
  allSamsungSettings: 'Tous les réglages Samsung',
  samsungHome: 'Accueil Samsung',
  samsungStore: 'Boutique Samsung',
  homeScreen: "Écran d'accueil",
  homeScreenSubtitle: 'Ton écran d’accueil, tes règles.',
  realSky: 'Ciel en temps réel',
  landscape: 'Paysage',
  random: 'Aléatoire',
  focusStyle: 'Sélection des applis',
  focusZoom: 'Agrandissement',
  focusRing: 'Contour',
  focusSize: 'Taille à la sélection',
  centeredClock: 'Horloge au centre',
  shootingStars: 'Étoiles filantes',
  exactHeight: 'Hauteur astronomique exacte',
  about: 'À propos et diagnostic',
  aboutSubtitle: 'Les informations utiles pour configurer Calm TV.',
  version: 'Version',
  platform: 'Plateforme',
  model: 'Modèle',
  firmware: 'Firmware',
  installedApps: 'Applis installées',
  performance: 'Performances',
  bootTime: 'Démarrage',
  bootValue: '{ready} ms (plateforme {platform}, interface {started})',
  keyToFrame: 'Touche → image',
  keyToLaunch: 'OK → lancement',
  latencyValue: 'médiane {median} ms · p95 {p95} ms · {count} mesures',
  animations: 'Animations',
  framesValue: '{fps} i/s · {dropped} % d’images perdues',
  memory: 'Mémoire JS',
  memoryValue: '{mb} Mo',
  notMeasured: 'Pas encore mesuré',
  errors: 'Erreurs',
  noErrors: 'Aucune',
  errorAt: 'à {at} ms',

  launching: 'Lancement…',
  input: 'Entrée {name}',
  backHint: 'Appuie sur <kbd>Échap</kbd> pour revenir à l’accueil',
  notConfigured: 'Identifiant à configurer (voir docs/tv-setup.md)',
  launchFailed: 'Impossible d’ouvrir {name}',

  editHome:
    '<span><b>OK</b> saisir / déposer</span><span><b>← →</b> déplacer</span><span><b>↓</b> retirer de l’accueil</span><span><b>Retour</b> terminer</span>',
  editLaunchpad:
    '<span><b>OK</b> ajouter / retirer de l’accueil</span><span><b>Retour</b> terminer</span>',
  keepOne: "Garde au moins une appli sur l'accueil",
  homeFull: "L'accueil est plein ({max} applis)",
  added: '{name} ajoutée à l’accueil',
  removed: '{name} retirée de l’accueil',

  failTitle: 'Calm TV a rencontré un problème',
  failHint: "Le bouton Home de la télécommande ramène toujours à l'accueil Samsung.",
  failRetry: 'Réessayer',
  failQuit: 'Quitter Calm TV',

  help: '<span><b>← → ↑ ↓</b> naviguer</span><span><b>Entrée</b> ouvrir</span><span><b>OK long</b> organiser</span><span><b>Échap</b> retour</span><span><b>T</b> journée accélérée</span><span><b>P</b> paysage</span>',

  scenes: {
    desert: 'Désert',
    mountains: 'Montagnes',
    beach: 'Plage',
    country: 'Campagne',
    lake: 'Lac',
    plains: 'Grandes Plaines',
    christmas: 'Noël',
  } satisfies Record<SceneId, string>,
};

type Dictionary = typeof fr;

const en: Dictionary = {
  locale: 'en-GB',
  wifi: 'Wi-Fi',
  bluetooth: 'Bluetooth',
  sources: 'Sources',
  settings: 'Settings',
  apps: 'Apps',
  allApps: 'Apps',
  allAppsTile: 'All apps',
  favorites: 'Favourites',
  otherApps: 'Other apps',
  addApps: 'Add',
  launchpadHint: 'Long-press OK to choose the apps on your home screen',

  connected: 'Connected',
  disconnected: 'Disconnected',
  notConnected: 'Not connected',
  network: 'Network',
  signal: 'Signal',
  band: 'Band',
  ipAddress: 'IP address',
  networkSettings: 'Network settings',
  pairedDevices: 'Paired devices',
  noDevices: 'No paired device',
  bluetoothSettings: 'Bluetooth settings',
  chooseInput: 'Choose an input.',
  noInputs: 'No input detected',
  tuner: 'TV / Antenna',

  customizeHome: 'Customise home screen',
  picture: 'Picture',
  sound: 'Sound',
  allSamsungSettings: 'All Samsung settings',
  samsungHome: 'Samsung home',
  samsungStore: 'Samsung store',
  homeScreen: 'Home screen',
  homeScreenSubtitle: 'Your home screen, your rules.',
  realSky: 'Real-time sky',
  landscape: 'Landscape',
  random: 'Random',
  focusStyle: 'App selection',
  focusZoom: 'Magnify',
  focusRing: 'Outline',
  focusSize: 'Selection size',
  centeredClock: 'Centred clock',
  shootingStars: 'Shooting stars',
  exactHeight: 'Exact astronomical height',
  about: 'About & diagnostics',
  aboutSubtitle: 'What you need to configure Calm TV.',
  version: 'Version',
  platform: 'Platform',
  model: 'Model',
  firmware: 'Firmware',
  installedApps: 'Installed apps',
  performance: 'Performance',
  bootTime: 'Start-up',
  bootValue: '{ready} ms (platform {platform}, interface {started})',
  keyToFrame: 'Key → frame',
  keyToLaunch: 'OK → launch',
  latencyValue: 'median {median} ms · p95 {p95} ms · {count} samples',
  animations: 'Animations',
  framesValue: '{fps} fps · {dropped}% of frames dropped',
  memory: 'JS memory',
  memoryValue: '{mb} MB',
  notMeasured: 'Not measured yet',
  errors: 'Errors',
  noErrors: 'None',
  errorAt: 'at {at} ms',

  launching: 'Launching…',
  input: 'Input {name}',
  backHint: 'Press <kbd>Esc</kbd> to go back home',
  notConfigured: 'App ID not configured (see docs/tv-setup.md)',
  launchFailed: 'Could not open {name}',

  editHome:
    '<span><b>OK</b> pick up / drop</span><span><b>← →</b> move</span><span><b>↓</b> remove from home</span><span><b>Back</b> done</span>',
  editLaunchpad: '<span><b>OK</b> add / remove from home</span><span><b>Back</b> done</span>',
  keepOne: 'Keep at least one app on the home screen',
  homeFull: 'The home screen is full ({max} apps)',
  added: '{name} added to home',
  removed: '{name} removed from home',

  failTitle: 'Calm TV ran into a problem',
  failHint: "The remote's Home button always takes you back to the Samsung home screen.",
  failRetry: 'Try again',
  failQuit: 'Quit Calm TV',

  help: '<span><b>← → ↑ ↓</b> navigate</span><span><b>Enter</b> open</span><span><b>Long OK</b> organise</span><span><b>Esc</b> back</span><span><b>T</b> fast-forward day</span><span><b>P</b> landscape</span>',

  scenes: {
    desert: 'Desert',
    mountains: 'Mountains',
    beach: 'Beach',
    country: 'Countryside',
    lake: 'Lake',
    plains: 'Great Plains',
    christmas: 'Christmas',
  },
};

const DICTIONARIES = { fr, en } as const;

export type Language = keyof typeof DICTIONARIES;
export type MessageKey = Exclude<keyof Dictionary, 'scenes' | 'locale'>;

let dictionary: Dictionary = fr;

/** Picks the dictionary matching a BCP 47 language tag (e.g. the TV's `navigator.language`). */
export function setLanguage(tag: string): Language {
  const language: Language = tag.toLowerCase().startsWith('fr') ? 'fr' : 'en';

  dictionary = DICTIONARIES[language];
  document.documentElement.lang = language;

  return language;
}

/** Translated string for `key`, with `{placeholders}` replaced by `vars`. */
export function t(key: MessageKey, vars: Record<string, string | number> = {}): string {
  return dictionary[key].replace(/\{(\w+)\}/g, (match, name: string) =>
    String(vars[name] ?? match),
  );
}

/** Display name of a landscape. */
export const sceneName = (id: SceneId): string => dictionary.scenes[id];

/** Locale used to format the clock and the date. */
export const locale = (): string => dictionary.locale;

/** Fills every element carrying `data-i18n` (text) or `data-i18n-label` (aria-label). */
export function translateDocument(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as MessageKey);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-label]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nLabel as MessageKey));
  });
}
