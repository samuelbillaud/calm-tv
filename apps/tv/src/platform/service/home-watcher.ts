/**
 * Calm TV's Home watcher: a Tizen web service, packaged with Calm TV only by
 * `pnpm tv:package --home-watcher` (docs/home-button.md). About every second it asks the TV's local
 * API whether Calm TV is on screen and, only once it is gone, which of the apps Calm TV told it about
 * is; `src/lib/home-watcher.ts` decides, and this file only does what it answers: launch Calm TV
 * again. One question at a time, each with a time limit: the API is slow while the TV is busy.
 *
 * In a trial build (`--home-watcher=trial`), it never launches anything: it only logs what it would
 * have done, so a press of Home on the real TV can be checked first.
 */

import {
  type KnownApp,
  type WatcherInput,
  askOrder,
  decodeMessage,
  firstShown,
  initialWatcher,
  localApiIds,
  needsApps,
  nextPollIn,
  watch,
  WATCHER_LOG_PORT,
  WATCHER_PORT,
} from '../../lib/home-watcher.ts';
import { WATCHED_APPS } from '../../lib/report.ts';
import { KNOWN_APPS } from '../known-apps.ts';

/** In the service, `require` loads Node's modules: the web service runtime is Node-based. */
declare const require: ((name: string) => unknown) | undefined;

const CALM_TV = 'CalmTvHome.CalmTV';
const LOCAL_API = 'http://127.0.0.1:8001/api/v2/applications/';
/** An answer slower than this is no answer: the watcher then does nothing. */
const ANSWER_MS = 1500;
/** A poll slower than this is logged: the TV was busy. */
const SLOW_POLL_MS = 1000;
const LOG_SIZE = 200;

let state = initialWatcher(true);
let timer: ReturnType<typeof setTimeout> | undefined;
let stopped = false;
/** The local API ID each followed app answers to; `null`: the API does not know it. */
const apiIds = new Map<string, string | null>();
let known: KnownApp[] = [];
/** The app last seen on screen, asked about first at the next poll. */
let lastShown: string | null = null;
let lastWhy = '';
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

/** What the local API answered about an app: its body, `'missing'` (404), or `null` (no answer). */
type Answer = string | 'missing' | null;

function answerOf(status: number | undefined, body: string): Answer {
  if (status === 200) {
    return body;
  }

  return status === 404 ? 'missing' : null;
}

/** GET on the local API, given up after `ANSWER_MS`. */
function get(url: string): Promise<Answer> {
  if (typeof fetch === 'function') {
    const abort = typeof AbortController === 'function' ? new AbortController() : null;
    const limit = setTimeout(() => abort?.abort(), ANSWER_MS);

    return Promise.race([
      fetch(url, { signal: abort?.signal }).then(async (response) =>
        answerOf(response.status, await response.text()),
      ),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), ANSWER_MS)),
    ])
      .catch(() => null)
      .finally(() => clearTimeout(limit));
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
          destroy(): void;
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
      response.on('end', () => resolve(answerOf(response.statusCode, body)));
    });

    request.on('error', () => resolve(null));
    request.setTimeout(ANSWER_MS, () => {
      request.destroy();
      resolve(null);
    });
  });
}

/** Whether the app is on screen, by its local API ID: `'missing'` if the API does not know it. */
async function visible(apiId: string): Promise<boolean | 'missing' | null> {
  const answer = await get(`${LOCAL_API}${encodeURIComponent(apiId)}`);

  if (answer === null || answer === 'missing') {
    return answer;
  }
  try {
    return (JSON.parse(answer) as { visible?: unknown }).visible === true;
  } catch {
    return null;
  }
}

/**
 * The local API ID an app answers to (kept once found), `null` if the API does not know it, or
 * `undefined` when it did not answer: then it is asked again next time.
 */
async function apiIdOf(app: KnownApp): Promise<string | null | undefined> {
  const found = apiIds.get(app.id);

  if (found !== undefined) {
    return found;
  }
  // Calm TV's own list knows more store IDs than the report's.
  const storeId = KNOWN_APPS[app.id]?.storeId ?? WATCHED_APPS[app.name];

  for (const id of localApiIds(app, storeId)) {
    // eslint-disable-next-line no-await-in-loop
    const answer = await visible(id);

    if (answer === null) {
      return undefined;
    }
    if (answer !== 'missing') {
      apiIds.set(app.id, id);
      note(`${app.name}: followed as ${id}`);

      return id;
    }
  }
  apiIds.set(app.id, null);
  note(`${app.name}: unknown to the local API`);

  return null;
}

/** Finds the local API's ID of every followed app not looked up yet, one after the other. */
async function learnIds(): Promise<void> {
  for (const app of known) {
    if (!apiIds.has(app.id)) {
      // eslint-disable-next-line no-await-in-loop
      await apiIdOf(app);
    }
  }
}

/** Whether a known app is on screen; an app the local API does not know is never seen. */
async function appShown(appId: string): Promise<boolean | null> {
  const app = known.find((item) => item.id === appId);
  const id = app ? await apiIdOf(app) : null;

  if (id === undefined) {
    return null;
  }
  if (id === null) {
    return false;
  }
  const answer = await visible(id);

  return answer === 'missing' ? false : answer;
}

function feed(input: WatcherInput): void {
  const step = watch(state, input);

  // Each change of mind once: a line a second while an app starts said nothing more.
  if (step.why !== lastWhy && !['shown', 'not seen yet'].includes(step.why)) {
    note(step.why);
  }
  lastWhy = step.why;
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
  const started = Date.now();
  const calm = await visible(CALM_TV);
  const calmVisible = calm === 'missing' ? null : calm;
  let visibleApps: string[] | null = [];

  // The apps are asked about only once Calm TV is gone and the watcher may act: most of the time,
  // one question is enough.
  if (calmVisible === false && needsApps(state)) {
    const order = askOrder(
      known.map((app) => app.id),
      state.away,
      lastShown,
    );

    visibleApps = await firstShown(order, appShown);
    lastShown = visibleApps?.[0] ?? lastShown;
  }
  const took = Date.now() - started;

  if (took > SLOW_POLL_MS) {
    note(`slow answers: ${took} ms`);
  }
  // A slow poll is stale: its answers may no longer be true.
  feed({
    type: 'poll',
    at: Date.now(),
    calmVisible: took > 2 * ANSWER_MS ? null : calmVisible,
    visibleApps,
  });
}

function schedule(): void {
  if (stopped) {
    return;
  }
  timer = setTimeout(() => {
    void poll()
      .catch((error: unknown) => note(`poll failed: ${String(error)}`))
      .then(schedule);
  }, nextPollIn(state));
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

    if (!known.some((item) => item.id === app.id)) {
      known = [...known, app];
    }
    // An app the local API cannot tell about (or that did not answer): the watcher cannot see it
    // leave, so it stands down.
    const apiId = await apiIdOf(app);

    feed({
      type: 'away',
      at: Date.now(),
      away: apiId ? { reason: 'app', appId: app.id } : { reason: 'untracked' },
    });
    // The other apps' IDs now, while the app plays, not once Home is pressed.
    await learnIds();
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
  schedule();
}

export function onStop(): void {
  note('stopped');
  stopped = true;
  if (timer !== undefined) {
    clearTimeout(timer);
  }
}
