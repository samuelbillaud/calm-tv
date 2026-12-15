/**
 * What a report build of Calm TV sends to `pnpm tv:report` (see scripts/report.ts).
 *
 * Only public web APIs, called from our own app: the installed apps as the TV describes them, the
 * running apps, which APIs this firmware has (for the Home watcher, docs/home-button.md), what the
 * TV's local API answers when asked from the TV itself, and whether each app's icon can be shown.
 * Nothing that identifies the TV or its owner is sent (see `redact`).
 */

import { appsToAsk, redact } from '../lib/report.ts';
import { call } from './tizen.ts';

const LOCAL_API = 'http://127.0.0.1:8001/api/v2/';
const TIMEOUT_MS = 3000;
const MAX_BODY = 600;

interface LocalAnswer {
  status: number | null;
  /** The answer (cut), or why there was none. */
  body: string;
  ms: number;
}

/** Fields of an installed app, as the TV reports them (whatever this firmware provides). */
const APP_FIELDS = [
  'id',
  'name',
  'iconPath',
  'version',
  'show',
  'categories',
  'installDate',
  'size',
  'packageId',
] as const;

export async function collectReport(api: TizenApi): Promise<Record<string, unknown>> {
  const apps = await call<TizenApplicationInformation[]>((ok, ko) =>
    api.application.getAppsInfo(ok, ko),
  );
  const contexts = await call<TizenApplicationContext[]>((ok, ko) =>
    api.application.getAppsContext(ok, ko),
  ).catch((error: unknown) => String(error));
  const running = Array.isArray(contexts) ? contexts.map((context) => context.appId) : [];
  const ownId = attempt(() => api.application.getCurrentApplication().appInfo.id);
  const device = await ask(LOCAL_API);
  const ids = appsToAsk(ownId, running);
  const answers = await Promise.all(ids.map((id) => ask(`${LOCAL_API}applications/${id}`)));
  const status = Object.fromEntries(ids.map((id, index) => [id, answers[index]]));

  return {
    apps: await Promise.all(
      apps.map(async (info) => {
        const fields: Record<string, unknown> = {};

        for (const field of APP_FIELDS) {
          fields[field] = (info as unknown as Record<string, unknown>)[field];
        }
        fields.iconLoads = info.show ? await iconLoads(info.iconPath) : null;

        return fields;
      }),
    ),
    running: contexts,
    apis: {
      addAppStatusChangeListener: typeof api.application.addAppStatusChangeListener,
      getAppsUsageInfo: typeof api.application.getAppsUsageInfo,
      messageport: typeof api.messageport,
      webapisAppcommon: typeof webapis === 'undefined' ? 'undefined' : typeof webapis.appcommon,
    },
    localApi: {
      device: { ...device, body: redactJson(device.body) },
      applications: status,
    },
    userAgent: navigator.userAgent,
    screen: { width: screen.width, height: screen.height, devicePixelRatio },
  };
}

/** Asks the TV's local API, from the TV. */
async function ask(url: string): Promise<LocalAnswer> {
  const start = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, { signal: controller.signal });
    const body = await response.text();

    return { status: response.status, body: body.slice(0, MAX_BODY), ms: since(start) };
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

function redactJson(body: string): unknown {
  try {
    return redact(JSON.parse(body));
  } catch {
    return body;
  }
}

const since = (start: number) => Math.round(performance.now() - start);

function attempt<T>(fn: () => T): T | null {
  try {
    return fn();
  } catch {
    return null;
  }
}

