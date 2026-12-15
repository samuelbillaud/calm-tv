<div align="center">

# Calm TV

**Un écran d’accueil calme et sans publicité pour les TV Samsung.**

L’heure, un paysage qui suit le vrai ciel, et seulement les applis que tu utilises.

[![Demo](https://github.com/samuelbillaud/calm-tv/actions/workflows/demo.yml/badge.svg)](https://github.com/samuelbillaud/calm-tv/actions/workflows/demo.yml)
[![Licence : MIT](https://img.shields.io/badge/licence-MIT-blue.svg)](LICENSE)

[**Essayer la démo dans le navigateur →**](https://samuelbillaud.github.io/calm-tv/demo/) · [Site et guides](https://samuelbillaud.github.io/calm-tv/fr/)

[English](README.md) · Français

![Calm TV au crépuscule : l’heure, un désert et quatre applis](docs/images/hero.jpg)

</div>

## Pourquoi

Les écrans d’accueil des TV connectées sont devenus des panneaux publicitaires : rangées sponsorisées,
bandes-annonces en lecture automatique, applis jamais demandées. Calm TV remplace tout ça par un écran paisible que
tu construis toi-même, sous la forme d’une simple appli web Tizen.

## Fonctionnalités

- **Un ciel vivant.** Le soleil et la lune suivent leur vraie trajectoire pour ta ville, avec la vraie phase de la
  lune, des étoiles la nuit et de temps en temps une étoile filante. Leur arc ne croise jamais l’horloge.
- **Sept paysages**, en aplats superposés : désert, montagnes, plage, campagne, lac, Grandes Plaines, et un village
  de Noël qui n’apparaît que du 1er décembre au 6 janvier. Un par jour au hasard (jamais deux jours de suite), ou
  celui de ton choix.
- **Seulement tes applis.** Jusqu’à cinq favorites sur l’accueil, toutes les autres à un clic dans Applications.
  Un appui long sur OK pour les réorganiser, les ajouter ou les retirer, comme sur iPhone.
- **Entrées et état à portée.** Les sources HDMI (avec des noms parlants comme « Switch »), le détail du Wi-Fi et du
  Bluetooth, et des raccourcis vers les réglages Samsung (image, son, tous les réglages).
- **Pensé pour la télécommande.** Navigation spatiale aux flèches, Retour revient toujours en arrière, aucun
  pointeur nécessaire.
- **Léger pour la TV.** Les animations n’utilisent que `transform` et `opacity` ; les applis se lancent
  immédiatement, la transition se joue en parallèle sans jamais les retarder.
- **Réversible.** L’accueil Samsung reste installé ; Calm TV est une appli que tu peux supprimer à tout moment.

![Les sept paysages, à différents moments de la journée](docs/images/landscapes.jpg)

| Réglages                                          | Applications                                                                  | Sources                                         |
| ------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------- |
| ![Popover des réglages](docs/images/settings.jpg) | ![Applications, avec toutes les applis installées](docs/images/launchpad.jpg) | ![Popover des sources](docs/images/sources.jpg) |

## État du projet

Calm TV est jeune. L’interface est complète et tourne dans n’importe quel navigateur ; l’intégration TV est en
cours de validation sur une Samsung Q68C de 2023 (Tizen 9).

| Sur la TV                                             | État                                                                                          |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Lister et lancer les applis installées                | Implémenté, à vérifier                                                                        |
| Détail du Wi-Fi, modèle et firmware                   | Implémenté, à vérifier                                                                        |
| Entrées HDMI                                          | Expérimental                                                                                  |
| Appareils Bluetooth associés                          | Expérimental                                                                                  |
| Ouvrir les réglages, la boutique et l’accueil Samsung | Identifiants à renseigner, voir [l’installation](docs/tv-setup.md#5-find-the-samsung-app-ids) |
| Faire ouvrir Calm TV par le bouton Home               | [En cours d’étude](docs/home-button.md)                                                       |

## TV compatibles

Calm TV demande une TV Samsung sous **Tizen 7 ou plus récent** (modèles 2023 et suivants) : elle est construite pour
leur moteur web, Chromium 94. Les TV plus anciennes ont un moteur plus ancien et ne sont pas prises en charge.
L’installation passe par le mode développeur de la TV (voir [l’installation](docs/tv-setup.md)).

| Modèle | Année | Tizen | Firmware | Calm TV       | Bouton Home ([sonde](docs/home-button.md)) |
| ------ | ----- | ----- | -------- | ------------- | ------------------------------------------ |
| Q68C   | 2023  | 7     | —        | En validation | Pas encore sondée                          |

Tu l’as essayée sur une autre TV ? Lance `pnpm tv:probe`, puis
[ouvre un retour TV](https://github.com/samuelbillaud/calm-tv/issues/new?template=tv-report.yml) pour qu’elle
rejoigne la liste.

## Essayer dans le navigateur

Il faut [Node.js](https://nodejs.org) 26 ou plus récent et [pnpm](https://pnpm.io) 12.

```sh
git clone https://github.com/samuelbillaud/calm-tv.git
cd calm-tv
ppnpm install
pnpm dev
```

Ouvre l’adresse affichée et utilise le clavier comme télécommande :

| Touche           | Action                                   |
| ---------------- | ---------------------------------------- |
| Flèches          | Se déplacer                              |
| Entrée           | Ouvrir                                   |
| Entrée maintenue | Réorganiser les applis                   |
| Échap            | Retour                                   |
| T                | Faire défiler une journée en 48 secondes |
| P                | Paysage suivant                          |

Dans le navigateur, Calm TV utilise des applis et des entrées d’exemple.

## L’installer sur la TV

Il faut une TV Samsung sous Tizen, un ordinateur sur le même réseau et les outils en ligne de commande gratuits de
Tizen Studio. La configuration initiale (mode développeur, certificat Samsung) est décrite pas à pas dans
**[docs/tv-setup.md](docs/tv-setup.md)** (en anglais). Ensuite :

```sh
pnpm tv:package   # construit et signe apps/tv/release/calm-tv-<version>.wgt
pnpm tv:install   # l’installe sur la TV
pnpm tv:run       # le lance
```

## Le personnaliser

Tout ce que tu voudras probablement changer se trouve dans **[apps/tv/src/config.ts](apps/tv/src/config.ts)** :

- `LOCATION` : ta ville, pour la vraie position du soleil et de la lune (Paris par défaut) ;
- `DEFAULT_FAVORITES` : les applis épinglées au premier lancement ;
- `INPUT_NAMES` : des noms parlants pour tes entrées (`'HDMI 2': 'Switch'`) ;
- `SAMSUNG_APPS` : les identifiants des écrans Samsung sur ton modèle ;
- ta propre icône pour n’importe quelle appli : une image nommée d’après son identifiant dans
  `apps/tv/public/app-icons/` (par exemple `org.tizen.netflix-app.png`). Le dossier n’est pas commité : les icônes
  sont souvent des logos de marque.

Puis sur la TV, dans **Réglages › Personnaliser l’accueil** : paysage, style et taille de la sélection, nom de l’appli sélectionnée, position de
l’horloge, étoiles filantes, ciel en temps réel et hauteur astronomique exacte.

Ajouter un paysage, c’est une entrée dans [apps/tv/src/scenes/catalog.ts](apps/tv/src/scenes/catalog.ts) et son nom dans
[apps/tv/src/i18n.ts](apps/tv/src/i18n.ts). Ajouter une langue, c’est un dictionnaire dans [apps/tv/src/i18n.ts](apps/tv/src/i18n.ts).

## Développement

| Commande                     | Rôle                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------- |
| `pnpm dev`                   | Serveur de développement avec rechargement à chaud                              |
| `pnpm build`                 | Build de production dans `dist/` (Chromium 94, un seul script classique)        |
| `pnpm check`                 | Lint, types et tests                                                            |
| `pnpm test`                  | Tests unitaires (Node) et tests d’interface (Chromium)                          |
| `pnpm test:visual`           | Comparaison de captures de chaque paysage (Linux, lancé par la CI)              |
| `pnpm format`                | Formate le code (`pnpm format:check` pour seulement vérifier)                   |
| `pnpm --filter calm-tv size` | Après un build : le poids de l’appli sur la TV (la CI échoue au-delà de 100 ko) |

La stack est volontairement réduite : **TypeScript** (strict), **Vite**, **Vitest** (avec son mode navigateur et
Playwright), **Oxlint** et **Oxfmt**. Aucun framework ni dépendance à l’exécution : l’appli entière pèse moins de
100 ko non compressée, et la CI le vérifie.

L’organisation du code, et ses raisons : **[docs/architecture.md](docs/architecture.md)** (en anglais).

## Revenir à l’accueil Samsung

Calm TV ne supprime ni ne modifie jamais l’accueil Samsung. Appuie sur Home, ou désinstalle Calm TV depuis
**Applis › Paramètres** sur la TV, ou avec `tizen uninstall -p CalmTvHome`.

Si Calm TV n’arrive pas à démarrer, elle affiche un écran de secours plutôt qu’un écran figé : **Réessayer**, ou
**Quitter Calm TV** pour retrouver ce que la TV affichait avant.

## Contribuer

Les issues et pull requests sont bienvenues, en particulier les retours sur d’autres modèles et versions de Tizen.
Les changements arrivent sur `main` par pull request. Avant d’en ouvrir une, lance `pnpm format:check` et
`pnpm check`. Les messages de commit suivent [Conventional Commits](https://www.conventionalcommits.org), en anglais ;
la CI les vérifie.

## Licence

[MIT](LICENSE) © Samuel Billaud. Icônes de [Lucide](https://lucide.dev) (ISC) ; voir
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Samsung, Tizen et les noms des services de streaming sont des
marques de leurs propriétaires respectifs ; Calm TV n’est affilié à aucun d’eux.
