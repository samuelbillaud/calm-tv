/**
 * Contents of the popovers: Wi-Fi, Bluetooth, Sources, Settings, Customise home screen, About.
 */

import type { Summary } from '../lib/stats.ts';
import type { MetricsSnapshot } from '../metrics.ts';
import type { InputSource, Platform, SystemTarget } from '../platform/types.ts';
import type { RecordedError } from '../safety.ts';
import type { PopoverSpec, Row, RowItem } from './popovers.ts';

import { INPUT_NAMES } from '../config.ts';
import { sceneName, t } from '../i18n.ts';
import { ICONS } from '../icons.ts';
import { itemAt } from '../lib/assert.ts';
import { type Prefs, ZOOM_STEPS } from '../prefs.ts';
import { SCENE_IDS } from '../scenes/catalog.ts';

export type PanelId = 'wifi' | 'bluetooth' | 'sources' | 'settings' | 'customize' | 'about';

export interface PanelContext {
  platform: Platform;
  prefs: Readonly<Prefs>;
  anchors: Record<'wifi' | 'bluetooth' | 'sources' | 'settings', HTMLElement>;
  version: string;
  setPref: <K extends keyof Prefs>(key: K, value: Prefs[K]) => void;
  openSystem: (target: SystemTarget, label: string) => void;
  switchToInput: (input: InputSource, label: string) => void;
  openPanel: (id: PanelId, row?: number) => void;
  /** Performance measures, when they are taken. */
  metrics: () => MetricsSnapshot | null;
  /** Uncaught errors recorded by the safety net, oldest first. */
  errors: () => readonly RecordedError[];
}

// ---------- Markup helpers (all dynamic text goes through textContent) ----------

function element(tag: string, className = '', text?: string): HTMLElement {
  const node = document.createElement(tag);

  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }

  return node;
}

/** A popover's title; a submenu also names its parent above it, where Back and ↑ lead. */
const header = (icon: string, title: string, subtitle?: string, parent?: string): string =>
  `${parent ? `<div class="back">${ICONS.chevronLeft}<span>${parent}</span></div>` : ''}` +
  `<h2>${icon}<span>${title}</span></h2>${subtitle ? `<p>${subtitle}</p>` : ''}`;

/** A focusable row: name on the left, a value or control on the right. */
function row(
  name: string | Node,
  value?: string | Node,
  options: Omit<Row, 'el'> & { dim?: boolean } = {},
): Row {
  const el = element('div', `prow${options.dim ? ' dim' : ''}`);
  const label = element('div', 'name');

  label.append(name);
  el.appendChild(label);
  if (value !== undefined) {
    el.appendChild(typeof value === 'string' ? element('div', 'meta', value) : value);
  }

  return {
    el,
    ...(options.enter && { enter: options.enter }),
    ...(options.adjust && { adjust: options.adjust }),
  };
}

/** A non-focusable "key: value" line. */
/** A value and its detail under it, smaller: a long value never runs into its label. */
function twoLines(value: string, detail: string): Node {
  const fragment = document.createDocumentFragment();

  fragment.append(value, element('small', 'detail', detail));

  return fragment;
}

function info(key: string, value: string | Node): HTMLElement {
  const el = element('div', 'info');

  el.append(element('span', 'key', key));
  const v = element('span');

  v.append(value);
  el.append(v);

  return el;
}

const separator = (): HTMLElement => element('div', 'separator');
const switchControl = (on: boolean): HTMLElement => element('div', `switch${on ? ' on' : ''}`);
const pill = (on: boolean, text: string): HTMLElement =>
  element('span', `pill${on ? '' : ' off'}`, text);

/** A chevron icon (a trusted SVG string from src/icons.ts). */
function chevronIcon(svg: string): HTMLElement {
  const el = element('span', 'chevron');

  el.innerHTML = svg;

  return el;
}

/** Opens a submenu. */
function chevron(): HTMLElement {
  const el = element('div', 'meta');

  el.append(chevronIcon(ICONS.chevronRight));

  return el;
}

/** A value changed with ← and →: the value between two chevrons. */
function choice(value: string): HTMLElement {
  const el = element('div', 'meta choice');

  el.append(
    chevronIcon(ICONS.chevronLeft),
    element('span', '', value),
    chevronIcon(ICONS.chevronRight),
  );

  return el;
}

function signalBars(level: number): HTMLElement {
  const bars = element('span', 'bars');

  for (let i = 1; i <= 4; i++) {
    const bar = element('i', i <= Math.round((level / 5) * 4) ? '' : 'off');

    bar.style.height = `${6 + i * 4}px`;
    bars.appendChild(bar);
  }

  return bars;
}

function inputIconAndName(label: string): DocumentFragment {
  const fragment = document.createDocumentFragment();

  fragment.append(element('span', 'input-icon'), label);

  return fragment;
}

const cycle = <T>(list: readonly T[], current: T, delta: number): T =>
  itemAt(list, (list.indexOf(current) + delta + list.length) % list.length);

/** Display name of an input: friendly name from the config, e.g. "Switch · HDMI 2". */
export function inputLabel(input: InputSource): string {
  if (input.kind === 'tuner') {
    return t('tuner');
  }
  const friendly = INPUT_NAMES[input.id];

  return friendly ? `${friendly} · ${input.id}` : input.id;
}

// ---------- Popovers ----------

export function createPanelSpecs(ctx: PanelContext): PopoverSpec<PanelId>[] {
  const { platform, anchors } = ctx;
  const settingsRow = (label: string, target: SystemTarget): Row =>
    row(label, chevron(), { enter: () => ctx.openSystem(target, label) });

  return [
    {
      id: 'wifi',
      anchor: anchors.wifi,
      header: () => header(ICONS.wifi, t('wifi')),
      rows: () => {
        const net = platform.network();
        const items: RowItem[] = [];

        if (net.type === 'none') {
          items.push(info(t('network'), pill(false, t('disconnected'))));
        } else {
          items.push(info(t('network'), net.ssid ?? (net.type === 'ethernet' ? 'Ethernet' : '—')));
          if (net.signal !== null) {
            items.push(info(t('signal'), signalBars(net.signal)));
          }
          if (net.band) {
            items.push(info(t('band'), net.band));
          }
          if (net.ip) {
            items.push(info(t('ipAddress'), net.ip));
          }
        }
        items.push(separator(), settingsRow(t('networkSettings'), 'network'));

        return items;
      },
    },

    {
      id: 'bluetooth',
      anchor: anchors.bluetooth,
      header: () => header(ICONS.bluetooth, t('bluetooth')),
      rows: async () => {
        const devices = await platform.bluetoothDevices();
        const items: RowItem[] = [element('div', 'info key', t('pairedDevices'))];

        if (!devices.length) {
          items.push(info(t('noDevices'), ''));
        }
        for (const device of devices) {
          items.push(
            info(
              device.name,
              pill(device.connected, device.connected ? t('connected') : t('notConnected')),
            ),
          );
        }
        items.push(separator(), settingsRow(t('bluetoothSettings'), 'bluetooth'));

        return items;
      },
    },

    {
      id: 'sources',
      anchor: anchors.sources,
      header: () => header(ICONS.monitor, t('sources'), t('chooseInput')),
      rows: async () => {
        const inputs = await platform.listInputs();

        if (!inputs.length) {
          return [info(t('noInputs'), '')];
        }

        return inputs.map((input) => {
          const label = inputLabel(input);
          const status =
            input.connected === null
              ? undefined
              : pill(input.connected, input.connected ? t('connected') : t('notConnected'));

          return row(inputIconAndName(label), status, {
            enter: () => ctx.switchToInput(input, label),
          });
        });
      },
    },

    {
      id: 'settings',
      anchor: anchors.settings,
      header: () => header(ICONS.settings, t('settings')),
      rows: () => [
        row(t('customizeHome'), chevron(), { enter: () => ctx.openPanel('customize') }),
        separator(),
        settingsRow(t('picture'), 'picture'),
        settingsRow(t('sound'), 'sound'),
        settingsRow(t('allSamsungSettings'), 'settings'),
        settingsRow(t('samsungHome'), 'smartHub'),
      ],
    },

    {
      id: 'customize',
      anchor: anchors.settings,
      parent: { id: 'settings', row: 0 },
      header: () => header(ICONS.settings, t('homeScreen'), t('homeScreenSubtitle'), t('settings')),
      rows: () => {
        const p = ctx.prefs;
        const toggle = (
          key: 'realSky' | 'clockCentered' | 'appNames' | 'meteors' | 'exactHeight',
          label: string,
        ): Row => {
          const flip = () => ctx.setPref(key, !ctx.prefs[key]);

          return row(label, switchControl(p[key]), { enter: flip, adjust: flip });
        };
        const scenes = ['random', ...SCENE_IDS] as const;
        const changeScene = (delta: -1 | 1) => ctx.setPref('scene', cycle(scenes, p.scene, delta));
        const changeFocus = () =>
          ctx.setPref('focusStyle', p.focusStyle === 'zoom' ? 'ring' : 'zoom');
        const changeZoom = (delta: -1 | 1) => {
          const i = Math.max(
            0,
            Math.min(ZOOM_STEPS.length - 1, ZOOM_STEPS.indexOf(p.zoom) + delta),
          );

          ctx.setPref('zoom', itemAt(ZOOM_STEPS, i));
        };

        return [
          toggle('realSky', t('realSky')),
          row(t('landscape'), choice(p.scene === 'random' ? t('random') : sceneName(p.scene)), {
            enter: () => changeScene(1),
            adjust: changeScene,
          }),
          row(t('focusStyle'), choice(p.focusStyle === 'zoom' ? t('focusZoom') : t('focusRing')), {
            enter: changeFocus,
            adjust: changeFocus,
          }),
          row(t('focusSize'), choice(`${p.zoom} %`), {
            adjust: changeZoom,
            dim: p.focusStyle !== 'zoom',
          }),
          toggle('appNames', t('appNames')),
          toggle('clockCentered', t('centeredClock')),
          toggle('meteors', t('shootingStars')),
          toggle('exactHeight', t('exactHeight')),
          separator(),
          row(t('about'), chevron(), { enter: () => ctx.openPanel('about') }),
        ];
      },
    },

    {
      id: 'about',
      anchor: anchors.settings,
      parent: { id: 'customize', row: 7 },
      header: () => header(ICONS.settings, t('about'), t('aboutSubtitle'), t('homeScreen')),
      rows: async () => {
        const system = platform.systemInfo();
        const items: RowItem[] = [
          info(t('version'), `Calm TV ${ctx.version}`),
          info(t('platform'), system.platform),
        ];

        if (system.model) {
          items.push(info(t('model'), system.model));
        }
        if (system.firmware) {
          items.push(info(t('firmware'), system.firmware));
        }
        items.push(...diagnostics(ctx.metrics(), ctx.errors()));
        items.push(separator(), element('div', 'info key', t('installedApps')));
        // Every app, hidden system apps included, with the IDs needed in src/config.ts.
        // Focusable so the list can be scrolled with the remote.
        for (const app of await platform.listApps({ includeHidden: true })) {
          const id = element('div', 'meta mono', app.id);

          items.push(row(app.name, id));
        }

        return items;
      },
    },
  ];
}

// ---------- Diagnostics ----------

const latency = (summary: Summary | null): string =>
  summary
    ? t('latencyValue', {
        median: Math.round(summary.median),
        p95: Math.round(summary.p95),
        count: summary.count,
      })
    : t('notMeasured');

/** The performance measures and the recorded errors, newest error first. */
function diagnostics(metrics: MetricsSnapshot | null, errors: readonly RecordedError[]): RowItem[] {
  const items: RowItem[] = [];

  if (metrics) {
    const { boot, frames, memoryMb } = metrics;

    items.push(
      separator(),
      element('div', 'info key', t('performance')),
      info(
        t('bootTime'),
        boot.ready === undefined
          ? t('notMeasured')
          : twoLines(
              t('bootValue', { ready: boot.ready }),
              t('bootDetail', {
                platform: boot.platform ?? '?',
                painted: boot.painted ?? '?',
                started: boot.started ?? '?',
              }),
            ),
      ),
      info(t('keyToFrame'), latency(metrics.keyToFrame)),
      info(t('keyToLaunch'), latency(metrics.keyToLaunch)),
      info(
        t('animations'),
        frames
          ? t('framesValue', {
              fps: Math.round(frames.fps),
              dropped: Math.round(frames.dropped * 100),
            })
          : t('notMeasured'),
      ),
    );
    if (memoryMb !== null) {
      items.push(info(t('memory'), t('memoryValue', { mb: memoryMb.toFixed(1) })));
    }
  }
  items.push(separator(), info(t('errors'), errors.length ? String(errors.length) : t('noErrors')));
  // Focusable, so a long list can be scrolled with the remote.
  const newestFirst = [...errors];

  newestFirst.reverse(); // not `toReversed()`: Chrome 110, the TV runs Chromium 94
  for (const error of newestFirst) {
    items.push(row(error.message, t('errorAt', { at: error.at }), { dim: true }));
  }

  return items;
}
