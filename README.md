<div align="center">

<img src="docs/images/logo.svg" width="96" height="96" alt="">

# Calm TV

**A calm, ad-free home screen for Samsung TVs.**

The time, a landscape that follows the real sky, and only the apps you use.

[![Demo](https://github.com/samuelbillaud/calm-tv/actions/workflows/demo.yml/badge.svg)](https://github.com/samuelbillaud/calm-tv/actions/workflows/demo.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[**Try the demo in your browser →**](https://samuelbillaud.github.io/calm-tv/demo/) · [Website and guides](https://samuelbillaud.github.io/calm-tv/)

English · [Français](README.fr.md)

![Calm TV at dusk: the time, a desert landscape and four apps](docs/images/hero.jpg)

</div>

## Why

Smart TV home screens have turned into billboards: sponsored rows, autoplaying trailers, apps you never asked for.
Calm TV replaces all of that with a quiet screen that you build yourself, as a regular Tizen web app.

## Features

- **A living sky.** The sun and the moon follow their real path for your city, with the real phase of the moon,
  stars at night and the occasional shooting star. Their arc never crosses the clock.
- **Seven landscapes**, flat and layered: desert, mountains, beach, countryside, lake, Great Plains, and a
  Christmas village that only shows up from 1 December to 6 January. One per day at random (never twice in a row),
  or the one you choose.
- **Only your apps.** Up to five favourites on the home screen, every other app one click away in Apps.
  Long-press OK to reorder them, add or remove them, iPhone style.
- **Inputs and status at hand.** HDMI sources (with friendly names like "Switch"), Wi-Fi and Bluetooth details,
  and shortcuts to Samsung's picture, sound and full settings.
- **Made for a remote.** Spatial navigation with the arrow keys, Back always goes back, nothing needs a pointer.
- **Light on the TV.** Animations only use `transform` and `opacity`; apps launch immediately, the transition runs
  alongside and never delays them.
- **Reversible.** The Samsung home screen stays installed; Calm TV is an app you can remove at any time.

![The seven landscapes, at different times of day](docs/images/landscapes.jpg)

| Settings                                      | Apps                                                         | Sources                                     |
| --------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------- |
| ![Settings popover](docs/images/settings.jpg) | ![Apps, with every installed app](docs/images/launchpad.jpg) | ![Sources popover](docs/images/sources.jpg) |

## Project status

Calm TV is young. The interface is complete and runs in any browser; the TV integration is being validated on a
2023 Samsung Q68C (Tizen 9).

| On the TV                                    | Status                                                                  |
| -------------------------------------------- | ----------------------------------------------------------------------- |
| List and launch installed apps               | Implemented, to be verified                                             |
| Wi-Fi details, model and firmware            | Implemented, to be verified                                             |
| HDMI inputs                                  | Experimental                                                            |
| Paired Bluetooth devices                     | Experimental                                                            |
| Open Samsung settings, store and home screen | Needs app IDs, see [setup](docs/tv-setup.md#5-find-the-samsung-app-ids) |
| Make the remote's Home button open Calm TV   | [Under investigation](docs/home-button.md)                              |

## Compatible TVs

Calm TV needs a Samsung TV with **Tizen 7 or later** (2023 models onwards): it is built for their web engine,
Chromium 94. Older TVs have an older engine and are not supported. Installing needs the TV's developer mode (see
[setup](docs/tv-setup.md)).

| Model | Year | Tizen | Firmware | Calm TV         | Home button ([probe](docs/home-button.md)) |
| ----- | ---- | ----- | -------- | --------------- | ------------------------------------------ |
| Q68C  | 2023 | 7     | —        | Being validated | Not probed yet                             |

Tried it on another TV? Run `pnpm tv:probe`, then
[open a TV report](https://github.com/samuelbillaud/calm-tv/issues/new?template=tv-report.yml) so it can join the
list.

## Try it in your browser

You need [Node.js](https://nodejs.org) 26 or later and [pnpm](https://pnpm.io) 12.

```sh
git clone https://github.com/samuelbillaud/calm-tv.git
cd calm-tv
ppnpm install
pnpm dev
```

Open the URL that is printed, and use your keyboard as the remote:

| Key        | Action                                 |
| ---------- | -------------------------------------- |
| Arrow keys | Move                                   |
| Enter      | Open                                   |
| Hold Enter | Reorder the apps                       |
| Escape     | Back                                   |
| T          | Fast-forward a whole day in 48 seconds |
| P          | Next landscape                         |

In the browser, Calm TV runs with sample apps and inputs.

## Install it on your TV

You need a Samsung TV running Tizen, a computer on the same network, and the free Tizen Studio command line tools.
The one-time setup (developer mode, Samsung certificate) is described step by step in
**[docs/tv-setup.md](docs/tv-setup.md)**. After that:

```sh
pnpm tv:package   # build and sign apps/tv/release/calm-tv-<version>.wgt
pnpm tv:install   # install it on the TV
pnpm tv:run       # start it
```

## Make it yours

Everything you are likely to change lives in **[apps/tv/src/config.ts](apps/tv/src/config.ts)**:

- `LOCATION`: your city, for the real position of the sun and the moon (Paris by default);
- `DEFAULT_FAVORITES`: the apps pinned on first launch;
- `INPUT_NAMES`: friendly names for your inputs (`'HDMI 2': 'Switch'`);
- `SAMSUNG_APPS`: the IDs of the Samsung screens on your model;
- your own icon for any app: put an image named after its ID in `apps/tv/public/app-icons/` (for example
  `org.tizen.netflix-app.png`). The folder is not committed: icons are often brand logos.

Then on the TV, in **Settings › Customise home screen**: landscape, focus style and size, name of the selected app, clock position, shooting
stars, real-time sky and exact astronomical height.

Adding a landscape takes one entry in [apps/tv/src/scenes/catalog.ts](apps/tv/src/scenes/catalog.ts) and its name in
[apps/tv/src/i18n.ts](apps/tv/src/i18n.ts). Adding a language takes one dictionary in [apps/tv/src/i18n.ts](apps/tv/src/i18n.ts).

## Development

| Command                      | What it does                                                      |
| ---------------------------- | ----------------------------------------------------------------- |
| `pnpm dev`                   | Development server with hot reload                                |
| `pnpm build`                 | Production build in `dist/` (Chromium 94, single classic script)  |
| `pnpm check`                 | Lint, types and tests                                             |
| `pnpm test`                  | Unit tests (Node) and interface tests (Chromium)                  |
| `pnpm test:visual`           | Screenshot comparisons of every landscape (Linux, run by CI)      |
| `pnpm test:visual:docker`    | The same on any computer with Docker, against `main` (or a ref)   |
| `pnpm format`                | Format the code (`pnpm format:check` to only check)               |
| `pnpm --filter calm-tv size` | After a build: the app's weight on the TV (CI fails above 100 kB) |

The stack is deliberately small: **TypeScript** (strict), **Vite**, **Vitest** (with its browser mode and
Playwright), **Oxlint** and **Oxfmt**. No framework and no runtime dependency: the whole app weighs less than 100 kB, uncompressed, and CI checks it.

How the code is organised, and why: **[docs/architecture.md](docs/architecture.md)**.

## Going back to the Samsung home screen

Calm TV never removes or modifies the Samsung home screen. Press the Home button, or uninstall Calm TV from
**Apps › Settings** on the TV, or with `tizen uninstall -p CalmTvHome`.

If Calm TV ever fails to start, it shows a fallback screen instead of a frozen one: **Try again**, or **Quit Calm
TV** to get back to what the TV showed before.

## Contributing

Issues and pull requests are welcome, especially reports from other TV models and Tizen versions.
Changes reach `main` through pull requests. Before opening one, run `pnpm format:check` and `pnpm check`.
Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), in English; CI checks them.

## License

[MIT](LICENSE) © Samuel Billaud. Icons by [Lucide](https://lucide.dev) (ISC); see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Samsung, Tizen and the names of streaming services are trademarks of
their respective owners; Calm TV is not affiliated with them.
