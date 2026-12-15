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
  appNames: 'Nom de l’appli sélectionnée',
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
  keyToFrame: 'Réaction à une touche',
  keyToLaunch: 'Lancement d’une appli',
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
  backHint: 'Appuie sur {key} pour revenir à l’accueil',
  notConfigured: 'Identifiant à configurer (voir docs/tv-setup.md)',
  launchFailed: 'Impossible d’ouvrir {name}',

  keyOk: 'OK',
  keyLongOk: 'OK long',
  keyBack: 'Retour',
  keyEnter: 'Entrée',
  keyEsc: 'Échap',
  keyT: 'T',
  keyP: 'P',
  hintPickUp: 'saisir / déposer',
  hintMove: 'déplacer',
  hintRemove: 'retirer de l’accueil',
  hintDone: 'terminer',
  hintToggle: 'ajouter / retirer de l’accueil',
  hintNavigate: 'naviguer',
  hintOpen: 'ouvrir',
  hintOrganise: 'organiser',
  hintBack: 'retour',
  hintFastForward: 'journée accélérée',
  hintLandscape: 'paysage',
  keepOne: "Garde au moins une appli sur l'accueil",
  homeFull: "L'accueil est plein ({max} applis)",
  added: '{name} ajoutée à l’accueil',
  removed: '{name} retirée de l’accueil',

  failTitle: 'Calm TV a rencontré un problème',
  failHint: "Le bouton Home de la télécommande ramène toujours à l'accueil Samsung.",
  failRetry: 'Réessayer',
  failQuit: 'Quitter Calm TV',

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
  appNames: 'Name of the selected app',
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
  keyToFrame: 'Response to a key',
  keyToLaunch: 'App launch',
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
  backHint: 'Press {key} to go back home',
  notConfigured: 'App ID not configured (see docs/tv-setup.md)',
  launchFailed: 'Could not open {name}',

  keyOk: 'OK',
  keyLongOk: 'Long OK',
  keyBack: 'Back',
  keyEnter: 'Enter',
  keyEsc: 'Esc',
  keyT: 'T',
  keyP: 'P',
  hintPickUp: 'pick up / drop',
  hintMove: 'move',
  hintRemove: 'remove from home',
  hintDone: 'done',
  hintToggle: 'add / remove from home',
  hintNavigate: 'navigate',
  hintOpen: 'open',
  hintOrganise: 'organise',
  hintBack: 'back',
  hintFastForward: 'fast-forward day',
  hintLandscape: 'landscape',
  keepOne: 'Keep at least one app on the home screen',
  homeFull: 'The home screen is full ({max} apps)',
  added: '{name} added to home',
  removed: '{name} removed from home',

  failTitle: 'Calm TV ran into a problem',
  failHint: "The remote's Home button always takes you back to the Samsung home screen.",
  failRetry: 'Try again',
  failQuit: 'Quit Calm TV',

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

/**
 * Translated string for `key`, with `{placeholders}` replaced by `vars`. It is plain text: show it
 * with `textContent`, or with `tNodes` when a placeholder is an element.
 */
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

/**
 * Translated text for `key`, with `{placeholders}` replaced by elements (a key, an icon…): the
 * translation stays plain text, and no HTML is parsed.
 */
export function tNodes(key: MessageKey, nodes: Record<string, Node>): DocumentFragment {
  const fragment = document.createDocumentFragment();

  for (const [i, part] of dictionary[key].split(/\{(\w+)\}/).entries()) {
    // Even parts are text, odd parts the names of the placeholders.
    fragment.append(i % 2 === 0 ? part : (nodes[part]?.cloneNode(true) ?? `{${part}}`));
  }

  return fragment;
}
