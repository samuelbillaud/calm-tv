/**
 * Texts of the home page, in English and French. Everything said here is in the README: keep them in step.
 */

import type { Locale } from './locales.ts';

const en = {
  lang: 'en',
  title: 'Calm TV · A calm, ad-free home screen for Samsung TVs',
  description:
    'The time, a landscape that follows the real sky, and only the apps you use. A free, open source home screen for Samsung TVs.',
  nav: { guides: 'Guides', demo: 'Demo', github: 'Source code on GitHub', language: 'Language' },
  theme: { group: 'Theme', light: 'Light', dark: 'Dark', auto: 'Automatic' },
  eyebrow: 'For Samsung TVs · Free and open source',
  heading: ['Your TV,', 'finally calm.'],
  lead: 'The time, a landscape that follows the real sky, and only the apps you use. No ads, no sponsored rows, no trailers playing on their own.',
  primary: 'Try the live demo',
  secondary: 'Install on your TV',
  compare: {
    before: 'Before',
    after: 'With Calm TV',
    slider: 'Compare a cluttered TV home screen with Calm TV',
    sponsored: 'Sponsored',
    trending: 'Trending now',
    forYou: 'Recommended for you',
    ad: 'Ad',
    watchNow: 'Watch now',
    afterAlt: 'Calm TV at dusk: the time, a desert landscape and four apps',
    note: 'Drag the bar. On the left, an illustration of a typical cluttered home screen.',
  },
  liveTitle: 'Try it now, live.',
  liveText:
    'This is the real app, running in your browser with sample apps. Your keyboard is the remote.',
  tvLabel: 'Calm TV, live: the real demo running in your browser',
  tvHint: 'Click the screen, then use the arrow keys, Enter and Esc.',
  skyTitle: 'A sky that lives with yours.',
  skyText:
    'The sun and the moon follow their real path for your city, with the real phase of the moon, stars at night and the occasional shooting star. Seven landscapes, one per day, never twice in a row.',
  skyAlt: 'The seven landscapes of Calm TV, at different times of day',
  featuresTitle: 'Everything you need. Nothing else.',
  features: [
    {
      icon: 'apps',
      title: 'Only your apps',
      text: 'Up to seven favourites on the home screen, every other app one click away. Long-press OK to reorder them.',
    },
    {
      icon: 'remote',
      title: 'Made for a remote',
      text: 'Spatial navigation with the arrow keys. Back always goes back. Nothing needs a pointer.',
    },
    {
      icon: 'inputs',
      title: 'Inputs at hand',
      text: 'HDMI sources with friendly names, Wi-Fi and Bluetooth details, and shortcuts to the picture and sound settings.',
    },
    {
      icon: 'light',
      title: 'Light on the TV',
      text: 'Apps launch immediately: the transition plays alongside and never delays them. The whole app weighs under 100 kB.',
    },
    {
      icon: 'snow',
      title: 'Seasons included',
      text: 'Desert, mountains, beach, countryside, lake, Great Plains, and a Christmas village from 1 December to 6 January.',
    },
    {
      icon: 'undo',
      title: 'Reversible',
      text: 'The Samsung home screen stays installed. Calm TV is an app you can remove at any time.',
    },
  ],
  screensTitle: 'Calm, down to the settings.',
  screens: [
    { image: 'settings', caption: 'Settings' },
    { image: 'launchpad', caption: 'All your apps' },
    { image: 'sources', caption: 'Sources' },
  ],
  principles: [
    'No ads, ever',
    'Open source, MIT',
    'No account, no tracking',
    'Removable at any time',
  ],
  ctaTitle: 'Make your TV yours again.',
  ctaText:
    'Try it in your browser now, then install it on your Samsung TV (Tizen 7 or later, 2023 models onwards).',
  footer: { license: 'MIT licence', guides: 'Guides', github: 'GitHub' },
};

type HomeTexts = typeof en;

const fr: HomeTexts = {
  lang: 'fr',
  title: 'Calm TV · Un écran d’accueil paisible et sans publicité pour les TV Samsung',
  description:
    'L’heure, un paysage qui suit le vrai ciel, et seulement les applis que tu utilises. Un écran d’accueil libre et gratuit pour les TV Samsung.',
  nav: { guides: 'Guides', demo: 'Démo', github: 'Code source sur GitHub', language: 'Langue' },
  theme: { group: 'Thème', light: 'Clair', dark: 'Sombre', auto: 'Automatique' },
  eyebrow: 'Pour les TV Samsung · Libre et gratuit',
  heading: ['Ta TV,', 'enfin au calme.'],
  lead: 'L’heure, un paysage qui suit le vrai ciel, et seulement les applis que tu utilises. Pas de publicité, pas de rangées sponsorisées, pas de bandes-annonces qui se lancent toutes seules.',
  primary: 'Essayer la démo en direct',
  secondary: 'L’installer sur ta TV',
  compare: {
    before: 'Avant',
    after: 'Avec Calm TV',
    slider: 'Comparer un écran d’accueil de TV encombré et Calm TV',
    sponsored: 'Sponsorisé',
    trending: 'Tendances',
    forYou: 'Recommandé pour toi',
    ad: 'Pub',
    watchNow: 'Regarder',
    afterAlt: 'Calm TV au crépuscule : l’heure, un paysage de désert et quatre applis',
    note: 'Fais glisser la barre. À gauche, une illustration d’un écran d’accueil encombré typique.',
  },
  liveTitle: 'Essaie-la en direct.',
  liveText:
    'C’est la vraie appli, qui tourne dans ton navigateur avec des applis d’exemple. Ton clavier sert de télécommande.',
  tvLabel: 'Calm TV en direct : la vraie démo, dans ton navigateur',
  tvHint: 'Clique sur l’écran, puis utilise les flèches, Entrée et Échap.',
  skyTitle: 'Un ciel qui vit avec le tien.',
  skyText:
    'Le soleil et la lune suivent leur vraie trajectoire pour ta ville, avec la vraie phase de la lune, des étoiles la nuit et de temps en temps une étoile filante. Sept paysages, un par jour, jamais deux fois de suite.',
  skyAlt: 'Les sept paysages de Calm TV, à différents moments de la journée',
  featuresTitle: 'Tout ce qu’il faut. Rien de plus.',
  features: [
    {
      icon: 'apps',
      title: 'Seulement tes applis',
      text: 'Jusqu’à sept favorites sur l’accueil, toutes les autres à un clic. Un appui long sur OK pour les réorganiser.',
    },
    {
      icon: 'remote',
      title: 'Pensé pour la télécommande',
      text: 'Navigation spatiale aux flèches. Retour revient toujours en arrière. Aucun pointeur nécessaire.',
    },
    {
      icon: 'inputs',
      title: 'Les entrées à portée',
      text: 'Les sources HDMI avec des noms parlants, le détail du Wi-Fi et du Bluetooth, et des raccourcis vers les réglages image et son.',
    },
    {
      icon: 'light',
      title: 'Léger pour la TV',
      text: 'Les applis se lancent immédiatement : la transition se joue en parallèle, sans les retarder. L’appli entière pèse moins de 100 ko.',
    },
    {
      icon: 'snow',
      title: 'Les saisons comprises',
      text: 'Désert, montagnes, plage, campagne, lac, Grandes Plaines, et un village de Noël du 1er décembre au 6 janvier.',
    },
    {
      icon: 'undo',
      title: 'Réversible',
      text: 'L’accueil Samsung reste installé. Calm TV est une appli que tu peux supprimer à tout moment.',
    },
  ],
  screensTitle: 'Calme, jusque dans les réglages.',
  screens: [
    { image: 'settings', caption: 'Réglages' },
    { image: 'launchpad', caption: 'Toutes tes applis' },
    { image: 'sources', caption: 'Sources' },
  ],
  principles: [
    'Jamais de publicité',
    'Libre, licence MIT',
    'Ni compte, ni pistage',
    'Supprimable à tout moment',
  ],
  ctaTitle: 'Reprends la main sur ta TV.',
  ctaText:
    'Essaie-la tout de suite dans ton navigateur, puis installe-la sur ta TV Samsung (Tizen 7 ou plus récent, modèles 2023 et suivants).',
  footer: { license: 'Licence MIT', guides: 'Guides', github: 'GitHub' },
};

export const HOME: Record<Locale, HomeTexts> = { en, fr };
