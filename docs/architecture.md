# Architecture

Calm TV is a Tizen web app: HTML, CSS and TypeScript, built by Vite into a single classic script. It has no runtime
dependency and no framework: the interface is small, its states are few, and a TV's web engine rewards doing little.

## Layout of the code

The repository is a pnpm workspace. The TV app is the `calm-tv` package in `apps/tv/`; the website (Astro and
Starlight, published on GitHub Pages with the demo under `/demo/`) is in `apps/site/` and turns `docs/` into its
guides at every build. Both use the Lucide icons of `packages/icons/`, copied as SVG strings, one export per icon
so each build keeps only what it uses. The tooling shared by every package (Oxlint, Oxfmt, commitlint) and the documentation
(`docs/`) stay at the root. Inside `apps/tv/`:

```
index.html              The stage: sky, landscape, top bar, clock, app row, overlays
src/
  main.ts               Entry point: safety net, styles, platform detection, start
  safety.ts             Fallback screen if the start fails, log of uncaught errors
  metrics.ts            Performance measures shown in About & diagnostics
  app.ts                Wires the views together and handles the remote control
  boot.ts               Boot sequence (sky → landscape → clock → apps → top bar)
  config.ts             What you change when you fork: city, favourites, input names, app IDs
  i18n.ts               French and English strings
  prefs.ts              User preferences, validated, in localStorage
  icons.ts              The icons in use, from packages/icons (Lucide, inlined)
  dev.ts                Browser-only shortcuts (fast-forward day, next landscape)

  lib/                  Small shared helpers
    assert.ts           `defined`, `itemAt`, `requireElement`: no non-null assertions
    stats.ts            Median, percentiles, frame rate and dropped frames (pure)
    apps.ts             Which apps are the user's, short names, local icons (pure)

  platform/             Everything that touches the device
    types.ts            The Platform interface
    tizen.ts            Samsung TV implementation (Tizen web APIs)
    demo.ts             Browser implementation, with sample apps and inputs
    known-apps.ts       Well-known apps: short names, store IDs, Calm TV's own tiles
    tizen-api.d.ts      Typings for the Tizen APIs in use

  sky/                  The sky
    astronomy.ts        Sun and moon positions, moon phase            (pure)
    arc.ts              Projection on screen, avoiding the clock      (pure)
    palette.ts          Sky colours by sun altitude                   (pure)
    render.ts           Paints the sky, the bodies and the landscape colours
    meteors.ts          Shooting stars

  scenes/               The landscapes
    catalog.ts          The seven landscapes, as data
    shapes.ts           Silhouettes (trees, houses, tipis…) as SVG
    landscape.ts        Builds the scenes in the SVG and switches between them
    rotation.ts         One landscape per day, never twice in a row  (pure)

  home/                 Apps
    favorites.ts        Pin, unpin, reorder                           (pure)
    squircle.ts         iOS-style continuous corners                  (pure)
    tiles.ts            App tiles
    row.ts              The home row
    launchpad.ts        Apps, every app: favourites first, then the others; scrolls

  ui/                   Interface pieces
    navigation.ts       Spatial and grid navigation                   (pure)
    keys.ts             Remote and keyboard keys → actions
    popovers.ts         Popover engine (anchoring, rows, remote keys)
    panels.ts           Popover contents: Wi-Fi, Bluetooth, Sources, Settings, About
    launch.ts           App launch transition
    clock.ts, toast.ts, geometry.ts

  styles/               base, sky, home, overlays, motion (keyframes and boot)

public/
  app-icons/            Your own app icons, named after the app ID (not committed)

tests/
  unit/                 Pure modules, in Node
  browser/              The real interface in Chromium: navigation, popovers, reorder, launch
  visual/               Screenshot comparison of every landscape at day, dusk and night
scripts/tv.ts           Package, install and run on the TV
tizen/                  Tizen manifest (config.xml) and app icon
```

Modules marked _pure_ have no DOM access and are covered by unit tests. Everything that depends on the device goes
through the `Platform` interface, so the whole interface runs in a browser with the demo platform, in development,
in tests and on the online demo alike.

## Decisions

**A fixed 1920×1080 stage.** The interface is laid out once, in TV pixels, and scaled to the screen. Every
position in the code is in stage pixels, whatever the screen.

**Cheap animations only.** Everything that moves uses `transform` and `opacity`, which the TV composites on its GPU.
Popovers blur their own panel only, never the whole screen.

**Apps launch immediately.** On OK, the app is launched and the expand transition plays at the same time; it never
adds a delay. When the user comes back, the tile shrinks back into place.

**Event-driven boot.** The boot sequence follows `animationend` events, not timers, so the first app is selected
exactly when the last tile has landed, on a fast computer as on a slow TV.

**One arc per day.** The sun and moon's on-screen arc is computed once per day: their height is adjusted so they
pass above the clock or below the date, while their timing and direction stay real. They never jump during the day.

**Only the user's apps.** A 2023 TV reports nearly 500 apps, and hundreds of system parts say they can be shown.
Calm TV keeps the apps from the Samsung store (a package ID of exactly ten letters and digits, Tizen's rule for
store apps) and the few preinstalled apps people use, listed by ID in `lib/apps.ts`; Samsung pages installed like
store apps are left out. Store names lose their tagline ("Spotify - Music and Podcasts" → "Spotify"), and
well-known apps get the name people use ("OQEE by Free" → "Free").

**The best icon available, never an empty tile.** In order: your own icon (`public/app-icons/<app ID>.png`, not
committed because icons are often brand logos); for a well-known app, Smart Hub's own tile, which the TV keeps in a
cache by store ID (`/opt/share/webappservice/apps_icon/all/<store ID>/304x304.png`: the official artwork, already
on the TV, with no request to the internet); the icon the app ships; and if an image cannot be loaded, a tile drawn
by Calm TV in the brand's colour, or with the app's name.

**A classic script for the TV.** Tizen 7's web engine is Chromium 94 (Tizen 9's is Chromium 120). The build targets it, and outputs a single
IIFE script without `type="module"`, which is the safest way to load code from a packaged app.

**Never a frozen screen.** The safety net is installed before anything else. If the start fails or the boot does
not finish within 15 seconds, a fallback screen offers to try again or, on the TV, to quit Calm TV. Later errors are
only recorded for the diagnostics: an error in a detail must not take down a home screen that works.

**Measured on the TV.** Start-up, key → frame, OK → launch, the frame rate of the animations and the JS memory are
measured by the app itself and shown in About & diagnostics, so a change can be judged on the real engine. Frames
are only sampled during the boot and for a second after each key: measuring never keeps the TV busy.

**Costly DOM calls once, and late.** The TV's engine is many times slower than a computer. `getPointAtLength` walks
an SVG path from its start: each landscape's ground is sampled once, the first time the landscape is shown (start-up
went from 9.1 s to 2.5 s on a 2023 TV). Some Tizen getters are costly too: `ApplicationInformation.size` measures
the package on disk, synchronously, and is never read.

**Under 100 kB.** The website promises it: the app as installed on the TV, uncompressed, weighs less than
100 kB, and CI fails above (`pnpm --filter calm-tv size`). No framework, no runtime dependency, the clock's font cut
down to the characters of a time, and the icons stored in a palette of 256 colours (`scripts/png.ts`), which halves
them with no visible change.

**Typed, tested, small.** TypeScript in strict mode (plus `noUncheckedIndexedAccess`), only erasable syntax so Node
runs the scripts directly, and tests at three levels: pure logic, interface behaviour, and pixels.
