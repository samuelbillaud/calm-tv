/**
 * Calm TV's Home watcher: a Tizen web service, packaged with Calm TV only by
 * `pnpm tv:package --home-watcher` (docs/home-button.md). Every second it asks the TV's local API
 * whether Calm TV, and the apps Calm TV told it about, are on screen; `src/lib/home-watcher.ts`
 * decides, and this file only does what it answers: launch Calm TV again.
 *
 * In a trial build (`--home-watcher=trial`), it never launches anything: it only logs what it would
 * have done, so a press of Home on the real TV can be checked first.
 */

import {
  type KnownApp,
  type WatcherInput,
  decodeMessage,
  initialWatcher,
  localApiIds,
  watch,
  WATCHER_LOG_PORT,
  WATCHER_PORT,
} from '../../lib/home-watcher.ts';
import { WATCHED_APPS } from '../../lib/report.ts';

/** In the service, `require` loads Node's modules: the web service runtime is Node-based. */
declare const require: ((name: string) => unknown) | undefined;

const CALM_TV = 'CalmTvHome.CalmTV';
const LOCAL_API = 'http://127.0.0.1:8001/api/v2/applications/';
const POLL_MS = 1000;
const LOG_SIZE = 200;

let state = initialWatcher(true);
let timer: ReturnType<typeof setInterval> | undefined;
/** The local API ID each followed app answered to; `null`: none did. */
const apiIds = new Map<string, string | null>();
let known: KnownApp[] = [];
const log: string[] = [];

function note(line: string): void {
  const entry = `${new Date().toISOString().slice(11, 19)} ${line}`;

  log.push(entry);
  if (log.length > LOG_SIZE) {
    log.shift();
  }
  try {
    tizen?.messageport
      ?.requestRemoteMessagePort(CALM_TV, WATCHER_LOG_PORT)
      .sendMessage([{ key: 'log', value: entry }]);
  } catch {
    // Calm TV is not listening (not running): the line stays in the log.
  }
}

/** GET on the local API: the body, or `null` (no answer, or not 200). */
function get(url: string): Promise<string | null> {
  if (typeof fetch === 'function') {
    return fetch(url)
      .then((response) => (response.ok ? response.text() : null))
      .catch(() => null);
  }
  const http = require?.('http') as
    | {
        get(
          url: string,
          callback: (response: {
            statusCode?: number;
            setEncoding(encoding: string): void;
            on(event: string, listener: (chunk?: string) => void): void;
          }) => void,
        ): {
          on(event: string, listener: () => void): void;
          setTimeout(ms: number, listener: () => void): void;
        };
      }
    | undefined;

  if (!http) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const request = http.get(url, (response) => {
      let body = '';

      response.setEncoding('utf8');
      response.on('data', (chunk) => (body += chunk ?? ''));
      response.on('end', () => resolve(response.statusCode === 200 ? body : null));
    });

    request.on('error', () => resolve(null));
    request.setTimeout(800, () => resolve(null));
  });
}

/** Whether the app is on screen, by its local API ID; `null`: no answer. */
async function visible(apiId: string): Promise<boolean | null> {
  const body = await get(`${LOCAL_API}${encodeURIComponent(apiId)}`);

  if (body === null) {
    return null;
  }
  try {
    return (JSON.parse(body) as { visible?: unknown }).visible === true;
  } catch {
    return null;
  }
}

/** The local API ID an app answers to, found once and kept. */
async function apiIdOf(app: KnownApp): Promise<string | null> {
  const found = apiIds.get(app.id);

  if (found !== undefined) {
    return found;
  }
  let answer: string | null = null;

  for (const id of localApiIds(app, WATCHED_APPS)) {
    // eslint-disable-next-line no-await-in-loop
    if ((await visible(id)) !== null) {
      answer = id;
      break;
    }
  }
  apiIds.set(app.id, answer);
  note(`${app.name}: ${answer ? `followed as ${answer}` : 'unknown to the local API'}`);

  return answer;
}

function feed(input: WatcherInput): void {
  const step = watch(state, input);

  if (step.why !== 'shown' && step.why !== 'not seen yet' && step.why !== 'gone') {
    note(step.why);
  }
  state = step.state;
  if (step.action !== 'bringBack') {
    return;
  }
  if (__WATCHER_TRIAL__) {
    note('trial: would bring Calm TV back');

    return;
  }
  note('brings Calm TV back');
  tizen?.application.launch(CALM_TV, undefined, (error) => note(`launch failed: ${error.message}`));
}

async function poll(): Promise<void> {
  const calmVisible = await visible(CALM_TV);
  const visibleApps: string[] = [];

  for (const app of known) {
    // eslint-disable-next-line no-await-in-loop
    const id = await apiIdOf(app);

    // eslint-disable-next-line no-await-in-loop
    if (id && (await visible(id))) {
      visibleApps.push(app.id);
    }
  }
  feed({ type: 'poll', at: Date.now(), calmVisible, visibleApps });
}

async function receive(data: { key: string; value: unknown }[]): Promise<void> {
  const message = decodeMessage(data);

  if (!message) {
    return;
  }
  if (message.type === 'known') {
    known = message.apps;
    note(`follows ${known.length} apps`);
  } else if (message.type === 'enabled') {
    feed({ type: 'enabled', at: Date.now(), on: message.on });
  } else if (message.away.reason === 'app' && 'name' in message.away) {
    const app = { id: message.away.appId, name: message.away.name };
    // An app the local API cannot tell about: the watcher cannot see it leave, so it stands down.
    const apiId = await apiIdOf(app);

    if (apiId && !known.some((item) => item.id === app.id)) {
      known = [...known, app];
    }
    feed({
      type: 'away',
      at: Date.now(),
      away: apiId ? { reason: 'app', appId: app.id } : { reason: 'untracked' },
    });
  } else {
    feed({ type: 'away', at: Date.now(), away: message.away });
  }
}

export function onStart(): void {
  note(`started${__WATCHER_TRIAL__ ? ' (trial: never launches)' : ''}`);
  try {
    tizen?.messageport
      ?.requestLocalMessagePort(WATCHER_PORT)
      .addMessagePortListener((data) => void receive(data));
  } catch (error) {
    note(`no message port: ${String(error)}`);
  }
  timer = setInterval(() => void poll(), POLL_MS);
}

export function onStop(): void {
  note('stopped');
  if (timer !== undefined) {
    clearInterval(timer);
  }
}
