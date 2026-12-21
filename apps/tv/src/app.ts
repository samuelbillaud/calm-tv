/**
 * Calm TV: wires the views together and handles the remote control.
 *
 * Screens: the home screen (app row + top bar), popovers, the Launchpad, and the app/input launch.
 * The focus is either on the app row or on the top bar; ↑ ↓ move between them spatially.
 */

import type { Metrics } from './metrics.ts';
import type { AppInfo, InputSource, Platform, SystemTarget } from './platform/types.ts';
import type { RecordedError } from './safety.ts';

import { bootStep } from './boot-steps.ts';
import { runBoot } from './boot.ts';
import { DEFAULT_FAVORITES, LOCATION, MAX_FAVORITES } from './config.ts';
import {
  defaultFavorites,
  moveFavorite,
  pruneFavorites,
  toggleFavorite,
} from './home/favorites.ts';
import { createLaunchpad, LAUNCHPAD_COLUMNS } from './home/launchpad.ts';
import { createHomeRow } from './home/row.ts';
import { appTint, installTileShape } from './home/tiles.ts';
import { setLanguage, t, translateDocument } from './i18n.ts';
import { ICONS } from './icons.ts';
import { itemAt, requireElement } from './lib/assert.ts';
import { type Prefs, loadPrefs, savePrefs } from './prefs.ts';
import { type SceneId, SCENE_IDS, SEASONAL_SCENES } from './scenes/catalog.ts';
import { createLandscape } from './scenes/landscape.ts';
import { sceneOfDay } from './scenes/rotation.ts';
import { startMeteors } from './sky/meteors.ts';
import { createSkyRenderer } from './sky/render.ts';
import { createClock } from './ui/clock.ts';
import { fitStage, layoutRect, visualRect } from './ui/geometry.ts';
import { backHint, HINTS, renderHints } from './ui/hints.ts';
import { type Action, actionOf, LONG_PRESS_MS } from './ui/keys.ts';
import { createLaunchTransition } from './ui/launch.ts';
import { clamp, moveInSections, nearestByX } from './ui/navigation.ts';
import { type PanelId, createPanelSpecs } from './ui/panels.ts';
import { createPopovers } from './ui/popovers.ts';
import { createToast } from './ui/toast.ts';

export interface AppOptions {
  platform: Platform;
  version: string;
  /** Current time in ms. Injectable for the demo's accelerated day and for tests. */
  now?: () => number;
  /** `false` disables the boot sequence and the shooting stars (tests, reduced motion). */
  motion?: boolean;
  /** Language tag; defaults to the TV/browser language. */
  language?: string;
  storage?: Storage;
  /** Performance measures, shown in About & diagnostics. */
  metrics?: Metrics;
  /** Uncaught errors recorded by the safety net, shown in About & diagnostics. */
  errors?: () => readonly RecordedError[];
}

export type Screen = 'home' | 'popover' | 'launchpad' | 'launch' | 'input';

export interface CalmTv {
  readonly screen: Screen;
  readonly prefs: Readonly<Prefs>;
  readonly scene: SceneId;
  /** Replaces the clock and redraws immediately. */
  setNow(now: () => number): void;
  /** Redraws the sky and the clock now. */
  tick(): void;
  showScene(id: SceneId): void;
  goHome(): void;
  /** Resolves once the boot sequence has selected the first app. */
  ready: Promise<void>;
  destroy(): void;
}

/** After the first app is selected: the top bar, which lands last, has landed by then. */
const BUILD_LAUNCHPAD_AFTER_MS = 800;

const $ = <T extends HTMLElement = HTMLElement>(selector: string): T => requireElement<T>(selector);

export async function startApp(options: AppOptions): Promise<CalmTv> {
  const { platform, version, motion = true } = options;
  let now = options.now ?? Date.now;
  const cleanups: (() => void)[] = [];
  const listen = <K extends keyof WindowEventMap>(
    type: K,
    handler: (event: WindowEventMap[K]) => void,
  ) => {
    window.addEventListener(type, handler);
    cleanups.push(() => window.removeEventListener(type, handler));
  };
  const every = (ms: number, fn: () => void) => {
    const id = window.setInterval(fn, ms);

    cleanups.push(() => window.clearInterval(id));
  };

  setLanguage(options.language ?? navigator.language);
  translateDocument();
  installTileShape();
  platform.init();

  const stage = $('#tv');
  const scaler = $('#scaler');

  fitStage(scaler);
  listen('resize', () => fitStage(scaler));
  stage.classList.toggle('demo', !platform.isTV);
  renderHints($('#help'), platform.isTV ? [] : HINTS.demo);

  // ---------- Top bar ----------
  const buttons = {
    wifi: $('#btn-wifi'),
    bluetooth: $('#btn-bluetooth'),
    sources: $('#btn-sources'),
    settings: $('#btn-settings'),
  };

  buttons.wifi.innerHTML = ICONS.wifi;
  buttons.bluetooth.innerHTML = ICONS.bluetooth;
  buttons.sources.innerHTML = ICONS.monitor;
  buttons.settings.innerHTML = ICONS.settings;
  const topButtons = [buttons.wifi, buttons.bluetooth, buttons.sources, buttons.settings];
  const topPanels: PanelId[] = ['wifi', 'bluetooth', 'sources', 'settings'];

  // ---------- State ----------
  const prefs = loadPrefs(options.storage);
  let apps: AppInfo[] = [];
  let favorites: string[] = [];
  let screen: Screen = 'home';
  let zone: 'row' | 'top' = 'row';
  let rowIndex = 0;
  let topIndex = 0;
  let gridIndex = 0;
  let editing = false;
  let grabbed = false;
  let booting = true;

  // ---------- Views ----------
  const toast = createToast($('#toast'));
  const clock = createClock($('#time'), $('#date'), $('#topclock'));
  const sceneFor = (time: number): SceneId =>
    prefs.scene === 'random' ? sceneOfDay(time, SCENE_IDS, SEASONAL_SCENES) : prefs.scene;
  const landscape = createLandscape(
    $<HTMLElement>('#land') as unknown as SVGSVGElement,
    $('#snowfall'),
    sceneFor(now()),
  );

  bootStep('landscape');
  const sky = createSkyRenderer(LOCATION); // after the landscape: it colours its gradients

  bootStep('sky');
  const row = createHomeRow($('#row'));
  const launchpad = createLaunchpad($('#launchpad'));
  const launch = createLaunchTransition(stage);
  const editbar = $('#editbar');

  bootStep('views');

  const favoriteApps = () =>
    favorites.map((id) => apps.find((app) => app.id === id)).filter((app) => app !== undefined);

  const persist = () => {
    savePrefs(prefs, options.storage);
  };

  // ---------- Rendering ----------
  const textBox = () =>
    prefs.clockCentered
      ? merge(layoutRect($('#time'), stage), layoutRect($('#date'), stage))
      : null;

  const tick = () => {
    const time = now();
    const scene = sceneFor(time);

    if (scene !== landscape.current) {
      landscape.show(scene);
    }
    // The clock first: the sun and the moon's arc avoids it, so it must be measured with its digits.
    clock.update(new Date(time));
    sky.render(time, scene, landscape.group, {
      realSky: prefs.realSky,
      exactHeight: prefs.exactHeight,
      textBox: textBox(),
    });
  };

  const applyLook = () => {
    stage.classList.toggle('focus-zoom', prefs.focusStyle === 'zoom');
    stage.style.setProperty('--z', String(prefs.zoom / 100));
    stage.style.setProperty('--zn', String(1 + (prefs.zoom / 100 - 1) * 0.3));
    stage.classList.toggle('clock-top', !prefs.clockCentered);
    stage.classList.toggle('no-app-names', !prefs.appNames);
    sky.invalidate();
  };

  const focusView = () => {
    // The tile of a launching app stays selected: the transition starts from it and returns to it.
    const rowFocused = (screen === 'home' && zone === 'row' && !booting) || screen === 'launch';

    row.focus(rowFocused ? rowIndex : null);
    topButtons.forEach((button, i) =>
      button.classList.toggle(
        'focused',
        !booting && zone === 'top' && screen !== 'launchpad' && i === topIndex,
      ),
    );
    if (launchpad.isOpen) {
      launchpad.focus(gridIndex);
    }
  };

  const renderRow = () => {
    const shown = favoriteApps();

    row.render(shown);
    platform.followApps(shown);
    rowIndex = clamp(rowIndex, 0, row.cells.length - 1);
    focusView();
  };

  const loadApps = async () => {
    const list = await platform.listApps().catch(() => null);

    // A failed read keeps the apps already shown (the home row read first, at the start).
    if (!list && apps.length > 0) {
      return;
    }
    apps = list ?? [];
    favorites = prefs.favorites
      ? pruneFavorites(prefs.favorites, apps, MAX_FAVORITES)
      : defaultFavorites(apps, DEFAULT_FAVORITES, MAX_FAVORITES);
    // Applications (hundreds of tiles and icons) is built after the intro, out of its way.
    if (!booting || launchpad.isOpen) {
      launchpad.render(apps, favorites);
    }
    renderRow();
  };

  const saveFavorites = (next: string[]) => {
    favorites = next;
    prefs.favorites = next;
    persist();
    renderRow();
    launchpad.updateBadges(favorites);
  };

  // ---------- Actions ----------
  const goHome = () => {
    if (screen === 'input') {
      platform.leaveInput();
    }
    document.documentElement.classList.remove('input-mode');
    if (screen === 'launch' || screen === 'input') {
      launch.close();
    }
    popovers.close();
    if (launchpad.isOpen) {
      launchpad.close();
    }
    stopEditing();
    screen = 'home';
    zone = 'row';
    focusView();
  };

  const launchApp = (app: AppInfo, from: HTMLElement | undefined) => {
    screen = 'launch';
    launch.open({
      title: app.name,
      subtitle: t('launching'),
      tint: appTint(app),
      from,
      showText: !platform.isTV,
      hint: backHint(),
    });
    focusView();
    // Launched immediately: the animation runs in parallel and never delays the app.
    options.metrics?.launched();
    platform.launchApp(app).catch(() => {
      toast(t('launchFailed', { name: app.name }));
      goHome();
    });
  };

  const openSystem = async (target: SystemTarget, label: string) => {
    options.metrics?.launched();
    const opened = await platform.openSystem(target);

    if (!opened) {
      toast(t('notConfigured'), 3200);

      return;
    }
    popovers.close();
    if (launchpad.isOpen) {
      launchpad.close();
    }
    screen = 'launch';
    launch.open({
      title: label,
      subtitle: 'Samsung',
      tint: '#1c2a44',
      showText: !platform.isTV,
      hint: backHint(),
    });
  };

  const switchToInput = (input: InputSource, label: string) => {
    popovers.close();
    screen = 'input';
    // On the TV the picture is drawn under the page: the page turns transparent while the input is shown.
    if (platform.isTV) {
      document.documentElement.classList.add('input-mode');
    }
    launch.open({
      title: label,
      subtitle: t('input', { name: input.id }),
      tint: '#202a3a',
      showText: !platform.isTV,
      hint: backHint(),
    });
    platform.switchToInput(input).catch(() => {
      toast(t('launchFailed', { name: label }));
      goHome();
    });
  };

  const setPref = <K extends keyof Prefs>(key: K, value: Prefs[K]) => {
    prefs[key] = value;
    persist();
    applyLook();
    tick();
    void popovers.refresh();
  };

  const popovers = createPopovers<PanelId>(
    stage,
    $('#panels'),
    createPanelSpecs({
      platform,
      prefs,
      anchors: buttons,
      version,
      setPref,
      openSystem,
      switchToInput,
      openPanel: (id, panelRow) => void popovers.open(id, panelRow),
      metrics: () => options.metrics?.snapshot() ?? null,
      errors: () => options.errors?.() ?? [],
    }),
  );

  bootStep('popovers');

  // ---------- Reorder mode ----------
  function startEditing() {
    editing = true;
    grabbed = false;
    stage.classList.add('editing');
    renderHints(editbar, screen === 'launchpad' ? HINTS.editLaunchpad : HINTS.editHome);
    editbar.classList.add('show');
  }

  function stopEditing() {
    editing = false;
    grabbed = false;
    row.grab(null);
    stage.classList.remove('editing');
    editbar.classList.remove('show');
    if (launchpad.isOpen) {
      // The apps added or removed move between the sections now; the selection follows its app.
      const id = launchpad.cells[gridIndex]?.dataset.id;

      launchpad.render(apps, favorites);
      gridIndex = Math.max(
        0,
        launchpad.cells.findIndex((cell) => cell.dataset.id === id),
      );
    }
  }

  const toggleHome = (id: string) => {
    const result = toggleFavorite(favorites, id, MAX_FAVORITES);
    const name = apps.find((app) => app.id === id)?.name ?? '';

    if (result.status === 'full') {
      toast(t('homeFull', { max: MAX_FAVORITES }));
    } else if (result.status === 'last') {
      toast(t('keepOne'));
    } else {
      saveFavorites([...result.favorites]);
      toast(t(result.status, { name }));
    }
  };

  // ---------- Remote control ----------
  const activate = () => {
    if (screen === 'launchpad') {
      const cell = launchpad.cells[gridIndex];

      if (!cell) {
        return;
      }
      if (editing) {
        if (cell.dataset.kind === 'app' && cell.dataset.id) {
          toggleHome(cell.dataset.id);
        }

        return;
      }
      if (cell.dataset.kind === 'store') {
        void openSystem('store', t('samsungStore'));

        return;
      }
      const app = apps.find((a) => a.id === cell.dataset.id);

      if (app) {
        launchpad.close();
        launchApp(app, undefined);
      }

      return;
    }
    if (zone === 'top') {
      screen = 'popover';
      focusView();
      void popovers.open(itemAt(topPanels, topIndex));

      return;
    }
    const cell = row.cells[rowIndex];

    if (!cell) {
      return;
    }
    if (editing) {
      if (cell.dataset.kind !== 'app') {
        return;
      }
      grabbed = !grabbed;
      row.grab(grabbed ? rowIndex : null);

      return;
    }
    if (cell.dataset.kind === 'launcher') {
      screen = 'launchpad';
      gridIndex = 0;
      // Favourites come first, in the order of the home screen, which may have changed.
      launchpad.render(apps, favorites);
      launchpad.open();
      focusView();

      return;
    }
    const app = apps.find((a) => a.id === cell.dataset.id);

    if (app) {
      launchApp(app, cell);
    }
  };

  const onRow = (action: Action) => {
    const lastApp = favorites.length - 1;

    if (editing && grabbed && (action === 'left' || action === 'right')) {
      const moved = moveFavorite(favorites, rowIndex, action === 'left' ? -1 : 1);

      if (moved) {
        rowIndex += action === 'left' ? -1 : 1;
        saveFavorites(moved);
        row.grab(rowIndex);
      }

      return;
    }
    switch (action) {
      case 'left':
      case 'right':
        rowIndex = clamp(
          rowIndex + (action === 'left' ? -1 : 1),
          0,
          editing ? lastApp : row.cells.length - 1,
        );
        break;
      case 'up':
        if (editing) {
          return;
        }
        zone = 'top';
        topIndex = nearestByX(
          topButtons.map((b) => centreX(b)),
          centreX(itemAt(row.cells, rowIndex)),
        );
        break;
      case 'down':
        const id = row.cells[rowIndex]?.dataset.id;

        if (editing && id) {
          toggleHome(id);
          rowIndex = clamp(rowIndex, 0, favorites.length - 1);
          grabbed = false;
          row.grab(null);
        }
        break;
      case 'back':
        if (editing) {
          stopEditing();
        }
        break;
      case 'enter':
        activate();
    }
    focusView();
  };

  const onTop = (action: Action) => {
    switch (action) {
      case 'left':
      case 'right':
        topIndex = clamp(topIndex + (action === 'left' ? -1 : 1), 0, topButtons.length - 1);
        break;
      case 'down':
      case 'back':
        zone = 'row';
        rowIndex = nearestByX(
          row.cells.map((c) => centreX(c)),
          centreX(itemAt(topButtons, topIndex)),
        );
        break;
      case 'enter':
        activate();

        return;
    }
    focusView();
  };

  const onLaunchpad = (action: Action) => {
    if (action === 'back' && editing) {
      stopEditing();
    } else if (action === 'back') {
      launchpad.close();
      screen = 'home';
    } else if (action === 'enter') {
      activate();
    } else {
      gridIndex = moveInSections(gridIndex, action, launchpad.sections, LAUNCHPAD_COLUMNS);
    }
    focusView();
  };

  const centreX = (el: HTMLElement) => {
    const box = visualRect(el, stage);

    return (box.l + box.r) / 2;
  };

  const handle = (action: Action) => {
    if (booting) {
      return;
    }
    switch (screen) {
      case 'launch':
      case 'input':
        if (action === 'back') {
          goHome();
        }

        return;
      case 'popover': {
        const result = popovers.handle(action);

        if (result.closed && !popovers.active && screen === 'popover') {
          screen = 'home';
          zone = 'top';
          if (result.move) {
            topIndex = clamp(
              topIndex + (result.move === 'left' ? -1 : 1),
              0,
              topButtons.length - 1,
            );
          }
          focusView();
        }

        return;
      }
      case 'launchpad':
        return onLaunchpad(action);
      case 'home':
        return zone === 'row' ? onRow(action) : onTop(action);
    }
  };

  // OK: a short press activates (on key up), a long press enters the reorder mode.
  let pressTimer = 0;
  let longPressed = false;
  const canReorder = () =>
    !editing && ((screen === 'home' && zone === 'row') || screen === 'launchpad');

  listen('keydown', (event) => {
    const action = actionOf(event);

    if (!action) {
      return;
    }
    event.preventDefault();
    if (action !== 'enter') {
      return handle(action);
    }
    if (event.repeat || pressTimer) {
      return;
    }
    if (!canReorder() || booting) {
      return handle('enter');
    }
    longPressed = false;
    pressTimer = window.setTimeout(() => {
      longPressed = true;
      startEditing();
    }, LONG_PRESS_MS);
  });
  listen('keyup', (event) => {
    if (actionOf(event) !== 'enter' || !pressTimer) {
      return;
    }
    window.clearTimeout(pressTimer);
    pressTimer = 0;
    if (!longPressed) {
      handle('enter');
    }
  });

  // ---------- Start ----------
  applyLook();
  bootStep('look');
  // The sky and the landscape get their colours before anything is awaited: their gradients have
  // none until then, and the TV showed black mountains while it read the apps.
  tick();
  options.metrics?.mark('painted');
  // The home row first, from the saved favourites alone: the whole list (for Applications) comes
  // next, without holding the start up. Without saved favourites, the defaults are found by name
  // in the whole list, so it is awaited.
  const quick = prefs.favorites ? platform.appsById(prefs.favorites.slice(0, MAX_FAVORITES)) : [];

  bootStep('favorites');

  if (quick.length > 0) {
    apps = quick;
    favorites = pruneFavorites(prefs.favorites ?? [], quick, MAX_FAVORITES);
    renderRow();
    bootStep('row');
    void loadApps().then(() => options.metrics?.mark('apps'));
  } else {
    await loadApps();
    options.metrics?.mark('apps');
  }
  // Again, now that the row is laid out: the sun and the moon's daily arc avoids the clock, whose
  // place depends on the row (painted before it, they would jump a second later).
  tick();
  every(1000, tick);
  bootStep('placed');
  platform.onAppsChanged(() => void loadApps());
  platform.onResume(() => {
    goHome();
    tick();
  });

  if (motion) {
    cleanups.push(
      startMeteors($('#meteors'), {
        canShow: () =>
          prefs.meteors &&
          sky.starLevel > 0.5 &&
          screen === 'home' &&
          document.visibilityState === 'visible',
        nextDelay: () => 9000 + Math.random() * 16000,
      }),
    );
  }

  bootStep('meteors');
  const ready = new Promise<void>((resolve) => {
    runBoot(
      stage,
      row.cells,
      {
        onTilesReady: () => {
          booting = false;
          focusView();
          resolve();
        },
      },
      motion,
    );
    bootStep('intro');
  });

  // Once the intro is over and the top bar has landed: Applications is built, so that it opens at
  // once. Built during the intro, its tiles and icons cost frames on the TV.
  void ready.then(() =>
    window.setTimeout(() => launchpad.render(apps, favorites), BUILD_LAUNCHPAD_AFTER_MS),
  );

  return {
    get screen() {
      return screen;
    },
    get prefs() {
      return prefs;
    },
    get scene() {
      return landscape.current;
    },
    setNow(next) {
      now = next;
      sky.invalidate();
      tick();
    },
    tick,
    showScene(id) {
      setPref('scene', id);
    },
    goHome,
    ready,
    destroy() {
      cleanups.forEach((cleanup) => cleanup());
    },
  };
}

function merge(
  a: { l: number; r: number; t: number; b: number },
  b: { l: number; r: number; t: number; b: number },
) {
  return {
    l: Math.min(a.l, b.l),
    r: Math.max(a.r, b.r),
    t: Math.min(a.t, b.t),
    b: Math.max(a.b, b.b),
  };
}
