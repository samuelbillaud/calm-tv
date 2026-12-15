/**
 * Texts of the home page, in English and French. Everything said here is in the README: keep them in step.
 */

import type { Locale } from './locales.ts';

const en = {
  lang: 'en',
  title: 'Calm TV: a calm, ad-free home screen for Samsung TVs',
  description:
    'The time, a landscape that follows the real sky, and only the apps you use. A free, open source home screen for Samsung TVs.',
  nav: { guides: 'Guides', demo: 'Demo', github: 'Source code on GitHub', language: 'Language' },
  theme: { group: 'Theme', light: 'Light', dark: 'Dark', auto: 'Automatic' },
  heading: ['Your TV,', 'finally calm.'],
  lead: 'A free, open source home screen for Samsung TVs: the time, a landscape that follows the real sky, and only the apps you use. No ads, no sponsored rows, no trailers playing on their own.',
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
  landscapesLabel: 'Landscape shown',
  landscapes: [
    {
      id: 'desert',
      icon: 'sunset',
      label: 'Desert',
      alt: 'The desert at dusk, with cacti, the crescent moon and the sun setting',
    },
    {
      id: 'mountains',
      icon: 'mountainSnow',
      label: 'Mountains',
      alt: 'Snowy mountains and fir trees in the late-morning sun',
    },
    {
      id: 'beach',
      icon: 'treePalm',
      label: 'Beach',
      alt: 'A beach and a palm tree at sunset, the moon rising over the sea',
    },
    {
      id: 'country',
      icon: 'wheat',
      label: 'Countryside',
      alt: 'Green hills and cypress trees under the midday sun',
    },
    {
      id: 'lake',
      icon: 'sailboat',
      label: 'Lake',
      alt: 'A lake at night under the full moon, with fir trees on the shore',
    },
    {
      id: 'plains',
      icon: 'tent',
      label: 'Great Plains',
      alt: 'Tipis and a campfire on the Great Plains at nightfall',
    },
    {
      id: 'christmas',
      icon: 'treePine',
      label: 'Christmas',
      alt: 'A snowy village at dusk, with a lit Christmas tree',
    },
  ],
  featuresTitle: 'What it does.',
  features: [
    {
      title: 'Only your apps',
      text: 'Up to seven favourites on the home screen, every other app one click away. Long-press OK to reorder them.',
    },
    {
      title: 'Made for a remote',
      text: 'Spatial navigation with the arrow keys. Back always goes back. Nothing needs a pointer.',
    },
    {
      title: 'Inputs at hand',
      text: 'HDMI sources with friendly names, Wi-Fi and Bluetooth details, and shortcuts to the picture and sound settings.',
    },
    {
      title: 'Light on the TV',
      text: 'Apps launch immediately: the transition plays alongside and never delays them. The whole app weighs under 100 kB.',
    },
    {
      title: 'Seasons included',
      text: 'Desert, mountains, beach, countryside, lake, Great Plains, and a Christmas village from 1 December to 6 January.',
    },
    {
      title: 'Reversible',
      text: 'The Samsung home screen stays installed. Calm TV is an app you can remove at any time.',
    },
  ],
  screensTitle: 'Calm, down to the settings.',
  screensLabel: 'Screen shown',
  screens: [
    {
      image: 'settings',
      caption: 'Settings',
      alt: 'The settings panel over the home screen: real-time sky, landscape, app selection, clock and shooting stars',
    },
    {
      image: 'launchpad',
      caption: 'All your apps',
      alt: 'Every installed app in a grid, over the blurred home screen',
    },
    {
      image: 'sources',
      caption: 'Sources',
      alt: 'The sources panel: the HDMI inputs with their names and whether something is connected, and the TV antenna',
    },
  ],
  principles: [
    'No ads, ever',
    'Open source, MIT',
    'No account, no tracking',
    'Removable at any time',
  ],
  ctaTitle: 'Install it on your TV.',
  ctaText:
    'For Samsung TVs on Tizen 7 or later (2023 models onwards). Count about 30 minutes the first time, with a free Samsung account: the guide covers every step.',
  ctaButton: 'Read the installation guide',
  footer: {
    license: 'Calm TV is free software under the MIT licence.',
    guides: 'Guides',
    github: 'GitHub',
  },
};

type HomeTexts = typeof en;

const fr: HomeTexts = {
  lang: 'fr',
  title: 'Calm TV : un écran d’accueil paisible et sans publicité pour les TV Samsung',
  description:
    'L’heure, un paysage qui suit le vrai ciel, et seulement les applis que tu utilises. Un écran d’accueil libre et gratuit pour les TV Samsung.',
  nav: { guides: 'Guides', demo: 'Démo', github: 'Code source sur GitHub', language: 'Langue' },
  theme: { group: 'Thème', light: 'Clair', dark: 'Sombre', auto: 'Automatique' },
  heading: ['Ta TV,', 'enfin au calme.'],
  lead: 'Un écran d’accueil libre et gratuit pour les TV Samsung : l’heure, un paysage qui suit le vrai ciel, et seulement les applis que tu utilises. Pas de publicité, pas de rangées sponsorisées, pas de bandes-annonces qui se lancent toutes seules.',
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
  landscapesLabel: 'Paysage affiché',
  landscapes: [
    {
      id: 'desert',
      icon: 'sunset',
      label: 'Désert',
      alt: 'Le désert au crépuscule, avec des cactus, le croissant de lune et le soleil couchant',
    },
    {
      id: 'mountains',
      icon: 'mountainSnow',
      label: 'Montagnes',
      alt: 'Des montagnes enneigées et des sapins dans le soleil de fin de matinée',
    },
    {
      id: 'beach',
      icon: 'treePalm',
      label: 'Plage',
      alt: 'Une plage et un palmier au coucher du soleil, la lune qui se lève sur la mer',
    },
    {
      id: 'country',
      icon: 'wheat',
      label: 'Campagne',
      alt: 'Des collines vertes et des cyprès sous le soleil de midi',
    },
    {
      id: 'lake',
      icon: 'sailboat',
      label: 'Lac',
      alt: 'Un lac la nuit sous la pleine lune, avec des sapins sur la rive',
    },
    {
      id: 'plains',
      icon: 'tent',
      label: 'Grandes Plaines',
      alt: 'Des tipis et un feu de camp dans les Grandes Plaines à la nuit tombante',
    },
    {
      id: 'christmas',
      icon: 'treePine',
      label: 'Noël',
      alt: 'Un village enneigé au crépuscule, avec un sapin illuminé',
    },
  ],
  featuresTitle: 'Ce qu’elle fait.',
  features: [
    {
      title: 'Seulement tes applis',
      text: 'Jusqu’à sept favorites sur l’accueil, toutes les autres à un clic. Un appui long sur OK pour les réorganiser.',
    },
    {
      title: 'Pensé pour la télécommande',
      text: 'Navigation spatiale aux flèches. Retour revient toujours en arrière. Aucun pointeur nécessaire.',
    },
    {
      title: 'Les entrées à portée',
      text: 'Les sources HDMI avec des noms parlants, le détail du Wi-Fi et du Bluetooth, et des raccourcis vers les réglages image et son.',
    },
    {
      title: 'Léger pour la TV',
      text: 'Les applis se lancent immédiatement : la transition se joue en parallèle, sans les retarder. L’appli entière pèse moins de 100 ko.',
    },
    {
      title: 'Les saisons comprises',
      text: 'Désert, montagnes, plage, campagne, lac, Grandes Plaines, et un village de Noël du 1er décembre au 6 janvier.',
    },
    {
      title: 'Réversible',
      text: 'L’accueil Samsung reste installé. Calm TV est une appli que tu peux supprimer à tout moment.',
    },
  ],
  screensTitle: 'Calme, jusque dans les réglages.',
  screensLabel: 'Écran affiché',
  screens: [
    {
      image: 'settings',
      caption: 'Réglages',
      alt: 'Le panneau des réglages sur l’écran d’accueil : ciel en temps réel, paysage, sélection des applis, horloge et étoiles filantes',
    },
    {
      image: 'launchpad',
      caption: 'Toutes tes applis',
      alt: 'Toutes les applis installées en grille, sur l’écran d’accueil flouté',
    },
    {
      image: 'sources',
      caption: 'Sources',
      alt: 'Le panneau des sources : les entrées HDMI avec leur nom et si un appareil est branché, et l’antenne TV',
    },
  ],
  principles: [
    'Jamais de publicité',
    'Libre, licence MIT',
    'Ni compte, ni pistage',
    'Supprimable à tout moment',
  ],
  ctaTitle: 'L’installer sur ta TV.',
  ctaText:
    'Pour les TV Samsung sous Tizen 7 ou plus récent (modèles 2023 et suivants). Compte environ 30 minutes la première fois, avec un compte Samsung gratuit : le guide détaille chaque étape.',
  ctaButton: 'Lire le guide d’installation',
  footer: {
    license: 'Calm TV est un logiciel libre sous licence MIT.',
    guides: 'Guides',
    github: 'GitHub',
  },
};

export const HOME: Record<Locale, HomeTexts> = { en, fr };
