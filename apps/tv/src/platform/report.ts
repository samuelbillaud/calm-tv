/**
 * What a report build of Calm TV sends to `pnpm tv:report` (see scripts/report.ts), step by step.
 *
 * Only public web APIs, called from our own app: the installed apps as the TV describes them, the
 * running apps, which APIs this firmware has (for the Home watcher, docs/home-button.md), what the
 * TV's local API answers when asked from the TV itself, and whether the apps' icons can be shown.
 * Each step is sent as soon as it is done, so a step that never ends is the first one missing.
 * Nothing that identifies the TV or its owner is sent (see `redact`).
 */

import { appsToAsk, redact } from '../lib/report.ts';
import { call } from './tizen.ts';

const LOCAL_API = 'http://127.0.0.1:8001/api/v2/';
const TIMEOUT_MS = 3000;
const MAX_BODY = 600;

/**
 * Fields of an installed app, as the TV reports them. Never `size`: Tizen computes it on the spot by
 * measuring the package on disk, which froze Calm TV for minutes over a few hundred apps.
 */
const APP_FIELDS = [
  'id',
  'name',
  'iconPath',
  'version',
  'show',
  'categories',
  'packageId',
] as const;

export type ReportStep = 'apps' | 'running' | 'localApi' | 'icons' | 'iconCache' | 'appsTiming';

export const REPORT_STEPS: readonly ReportStep[] = [
  'apps',
  'running',
  'localApi',
  'icons',
  'iconCache',
  'appsTiming',
];

export async function collectStep(api: TizenApi, step: ReportStep): Promise<unknown> {
  switch (step) {
    case 'apps':
      return (await installedApps(api)).map((info) => {
        const fields: Record<string, unknown> = {};

        for (const field of APP_FIELDS) {
          fields[field] = (info as unknown as Record<string, unknown>)[field];
        }

        return fields;
      });
    case 'running':
      return {
        contexts: await runningApps(api).catch((error: unknown) => String(error)),
        apis: {
          addAppStatusChangeListener: typeof api.application.addAppStatusChangeListener,
          getAppsUsageInfo: typeof api.application.getAppsUsageInfo,
          messageport: typeof api.messageport,
          webapisAppcommon: typeof webapis === 'undefined' ? 'undefined' : typeof webapis.appcommon,
        },
      };
    case 'localApi': {
      const running = await runningApps(api).catch(() => []);
      const ownId = attempt(() => api.application.getCurrentApplication().appInfo.id);
      const device = await ask(LOCAL_API);
      const applications: Record<string, { status: number | null; body: string; ms: number }> = {};

      for (const id of appsToAsk(
        ownId,
        running.map((context) => context.appId),
      )) {
        // One at a time: the TV's local API is slow, and is not asked for everything at once.
        // eslint-disable-next-line no-await-in-loop
        applications[id] = await ask(`${LOCAL_API}applications/${id}`);
      }

      return {
        device: { ...device, body: redactJson(device.body) },
        applications: cut(applications),
      };
    }
    case 'icons': {
      const icons: Record<string, boolean | null> = {};

      for (const info of (await installedApps(api)).filter((app) => app.show)) {
        // One at a time, so the TV is never asked to decode hundreds of images together.
        // eslint-disable-next-line no-await-in-loop
        icons[info.id] = await iconLoads(info.iconPath);
      }

      return icons;
    }
    case 'appsTiming':
      return appsTiming(api);
    case 'iconCache': {
      // Smart Hub's own tiles, cached on the TV by store ID; the local API names each store ID.
      const folders = await listDirectory(api, `${ICON_CACHE}all`).catch((error: unknown) =>
        String(error),
      );

      if (typeof folders === 'string') {
        return { error: folders };
      }
      const tiles: Record<string, unknown> = {};

      for (const storeId of folders.filter((name) => /^\d+$/.test(name))) {
        // eslint-disable-next-line no-await-in-loop
        const answer = await ask(`${LOCAL_API}applications/${storeId}`);
        // eslint-disable-next-line no-await-in-loop
        const loads = await iconLoads(`${ICON_CACHE}all/${storeId}/304x304.png`);

        tiles[storeId] = { name: nameIn(answer.body), loads };
      }

      return { folders, tiles };
    }
  }
}

const ICON_CACHE = '/opt/share/webappservice/apps_icon/';

function listDirectory(api: TizenApi, path: string): Promise<string[]> {
  const { filesystem } = api;

  if (!filesystem) {
    return Promise.reject(new Error('tizen.filesystem is missing'));
  }

  return call<string[]>((ok, ko) => filesystem.listDirectory(path, ok, ko));
}

/** The app name in an answer of the local API, if any. */
function nameIn(body: string): string | null {
  try {
    const { name } = JSON.parse(body) as { name?: unknown };

    return typeof name === 'string' ? name : null;
  } catch {
    return null;
  }
}

const installedApps = (api: TizenApi) =>
  call<TizenApplicationInformation[]>((ok, ko) => api.application.getAppsInfo(ok, ko));

const runningApps = (api: TizenApi) =>
  call<TizenApplicationContext[]>((ok, ko) => api.application.getAppsContext(ok, ko));

/** Asks the TV's local API, from the TV. */
async function ask(url: string) {
  const start = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, { signal: controller.signal });
    const body = await response.text();

    return { status: response.status, body, ms: since(start) };
  } catch (error) {
    return { status: null, body: String(error), ms: since(start) };
  } finally {
    clearTimeout(timer);
  }
}

/** Whether the page can show this icon (`null` without a path). */
function iconLoads(path: string): Promise<boolean | null> {
  if (!path) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const image = new Image();
    const timer = setTimeout(() => resolve(false), TIMEOUT_MS);

    image.addEventListener('load', () => {
      clearTimeout(timer);
      resolve(image.naturalWidth > 0);
    });
    image.addEventListener('error', () => {
      clearTimeout(timer);
      resolve(false);
    });
    image.src = path;
  });
}

/** The answer without what identifies the TV; an answer that is not JSON is only cut. */
function redactJson(body: string): unknown {
  try {
    return redact(JSON.parse(body));
  } catch {
    return body.slice(0, MAX_BODY);
  }
}

/** Long answers cut, once they no longer need to be read as JSON. */
function cut(answers: Record<string, { body: string }>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(answers).map(([id, answer]) => [
      id,
      { ...answer, body: answer.body.slice(0, MAX_BODY) },
    ]),
  );
}

const since = (start: number) => Math.round(performance.now() - start);

function attempt<T>(fn: () => T): T | null {
  try {
    return fn();
  } catch {
    return null;
  }
}

/**
 * How long reading the apps takes, to choose what the start waits for: the whole list at once
 * (`getAppsInfo`, asynchronous), or each app of the home row alone (`getAppInfo`, synchronous).
 * `longestFrameMs` is the longest time between two frames meanwhile: a frozen screen.
 */
async function appsTiming(api: TizenApi) {
  const ids = [...document.querySelectorAll<HTMLElement>('#row .cell[data-id]')].map(
    (cell) => cell.dataset.id ?? '',
  );
  const one: Record<string, number | string> = {};

  for (const id of ids) {
    const start = performance.now();

    try {
      api.application.getAppInfo?.(id);
      one[id] = since2(start);
    } catch (error) {
      one[id] = String(error);
    }
  }
  const all: { ms: number; apps: number; longestFrameMs: number }[] = [];

  for (let run = 0; run < 3; run++) {
    let longest = 0;
    let previous = performance.now();
    let watching = true;
    const watch = (time: number) => {
      longest = Math.max(longest, time - previous);
      previous = time;
      if (watching) {
        requestAnimationFrame(watch);
      }
    };

    requestAnimationFrame(watch);
    const start = performance.now();
    // eslint-disable-next-line no-await-in-loop
    const apps = await installedApps(api);
    const ms = since2(start);

    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => requestAnimationFrame(resolve));
    watching = false;
    all.push({ ms, apps: apps.length, longestFrameMs: Math.round(longest) });
  }

  return { getAppInfo: one, getAppsInfo: all };
}

const since2 = (start: number) => Math.round((performance.now() - start) * 10) / 10;
