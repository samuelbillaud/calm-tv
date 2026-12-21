/**
 * The Home watcher's decisions (docs/home-button.md), without any device access: the service feeds
 * it what it sees, and does what it answers.
 *
 * The Home key never reaches Calm TV, but its effect can be seen: Calm TV leaves the screen without
 * having launched anything. Calm TV tells the watcher before it leaves on purpose (an app, a source,
 * Samsung's home); when it leaves without a word, and no app it knows is on screen, the watcher
 * brings it back. Whenever in doubt, it does nothing: a watcher that fights the user is worse than
 * none.
 */

/** What Calm TV says before it leaves the screen on purpose. */
export type Away =
  /** An app it launched: the watcher waits for it to show, then for it to leave. */
  | { reason: 'app'; appId: string }
  /**
   * An input source or Samsung's home, chosen in Calm TV, or an app the TV's local API cannot tell
   * about: the watcher stands down until Calm TV shows again.
   */
  | { reason: 'source' | 'samsung' | 'untracked' };

export type WatcherInput =
  /**
   * What the TV's local API answered: whether Calm TV is on screen, and which known apps are (see
   * `firstShown`). `null`: no answer, and the watcher never acts blind.
   */
  | {
      type: 'poll';
      at: number;
      calmVisible: boolean | null;
      visibleApps: readonly string[] | null;
    }
  | { type: 'away'; at: number; away: Away }
  | { type: 'enabled'; at: number; on: boolean };

export type WatcherAction = 'none' | 'bringBack';

export interface WatcherState {
  enabled: boolean;
  /** Calm TV was seen on screen since the watcher started (it never acts before). */
  seen: boolean;
  /** Calm TV is on screen, as of the last answer. */
  shown: boolean;
  away: (Away & { at: number; appSeen: boolean }) | null;
  /** Since when Calm TV has been gone with no app known on screen, or `null`. */
  goneSince: number | null;
  /** When the watcher brought Calm TV back, latest last: a loop guard. */
  bringBacks: number[];
}

/** Gone this long without a word, and with no known app on screen: Home was pressed. */
export const GONE_FOR_MS = 1200;
/** Pause between two polls, counted from the end of the last one: polls never overlap. */
export const POLL_MS = 1000;
/** The same pause while Calm TV's absence is being confirmed: the watcher acts sooner. */
export const CONFIRM_POLL_MS = 300;
/** An app launched from Calm TV may take this long to show. */
export const LAUNCH_GRACE_MS = 15_000;
/** Brought back this many times within a minute: something else is going on, the watcher stops. */
export const MAX_BRING_BACKS = 3;
const BRING_BACK_WINDOW_MS = 60_000;

export const initialWatcher = (enabled: boolean): WatcherState => ({
  enabled,
  seen: false,
  shown: false,
  away: null,
  goneSince: null,
  bringBacks: [],
});

export interface WatcherStep {
  state: WatcherState;
  action: WatcherAction;
  /** Why, for the log. */
  why: string;
}

const keep = (state: WatcherState, why: string): WatcherStep => ({ state, action: 'none', why });

export function watch(state: WatcherState, input: WatcherInput): WatcherStep {
  if (input.type === 'enabled') {
    return keep(
      { ...initialWatcher(input.on), bringBacks: state.bringBacks },
      input.on ? 'on' : 'off',
    );
  }
  if (input.type === 'away') {
    return keep(
      { ...state, away: { ...input.away, at: input.at, appSeen: false }, goneSince: null },
      `away: ${input.away.reason}`,
    );
  }
  if (!state.enabled) {
    return keep(state, 'off');
  }
  if (input.calmVisible === null) {
    // No answer from the TV: never act blind.
    return keep({ ...state, goneSince: null }, 'no answer');
  }
  if (input.calmVisible) {
    return keep({ ...state, seen: true, shown: true, away: null, goneSince: null }, 'shown');
  }
  const next: WatcherState = { ...state, shown: false };

  if (!state.seen) {
    return keep(next, 'not seen yet');
  }
  const { away } = state;

  if (away && away.reason !== 'app') {
    return keep(next, `stands down: ${away.reason}`);
  }
  if (input.visibleApps === null) {
    // Calm TV is gone, but whether an app took its place is not known: an app that did not answer
    // may be the one on screen.
    return keep({ ...next, goneSince: null }, 'no answer about the apps');
  }
  if (away?.reason === 'app') {
    if (input.visibleApps.includes(away.appId)) {
      return keep({ ...next, away: { ...away, appSeen: true }, goneSince: null }, 'app shown');
    }
    if (!away.appSeen) {
      // Never seen on screen: still starting, or an app the local API reports wrongly. Either way,
      // bringing Calm TV back could pull the user out of it: past the grace, the watcher stands down.
      return input.at - away.at < LAUNCH_GRACE_MS
        ? keep(next, 'app starting')
        : keep({ ...next, away: { ...away, reason: 'untracked' } }, 'app never seen: stands down');
    }
  }
  if (input.visibleApps.length > 0) {
    return keep({ ...next, goneSince: null }, 'a known app is shown');
  }
  const goneSince = state.goneSince ?? input.at;

  if (input.at - goneSince < GONE_FOR_MS) {
    return keep({ ...next, goneSince }, 'gone');
  }
  const recent = state.bringBacks.filter((at) => input.at - at < BRING_BACK_WINDOW_MS);

  if (recent.length >= MAX_BRING_BACKS) {
    return keep({ ...initialWatcher(false), bringBacks: recent }, 'loop guard: off');
  }

  return {
    // Waits for Calm TV to show again before anything else: never twice for one press.
    state: { ...next, seen: false, away: null, goneSince: null, bringBacks: [...recent, input.at] },
    action: 'bringBack',
    why: away ? 'the app left' : 'left without a word',
  };
}

/**
 * Whether the next poll must ask about the apps, beyond Calm TV: only when Calm TV is gone and the
 * watcher may act. Most of the time, one question a second is enough.
 */
export const needsApps = (state: WatcherState): boolean =>
  state.enabled && state.seen && !state.shown && !(state.away && state.away.reason !== 'app');

/**
 * The order to ask about apps in, so that the one on screen is usually found first: the app Calm TV
 * launched, then the one last seen on screen, then the other known ones.
 */
export function askOrder(
  known: readonly string[],
  away: WatcherState['away'],
  lastShown: string | null,
): string[] {
  const first = away?.reason === 'app' ? [away.appId] : [];

  return [...new Set([...first, ...(lastShown ? [lastShown] : []), ...known])];
}

/**
 * Asks about the apps one at a time, in order, and stops at the first one on screen: its ID alone,
 * none (`[]`), or `null` when an app did not answer before one was found (it may be the one shown).
 * One at a time, as the TV's local API is slow to answer while it is busy.
 */
export async function firstShown(
  order: readonly string[],
  ask: (appId: string) => Promise<boolean | null>,
): Promise<string[] | null> {
  const [first, ...rest] = order;

  if (first === undefined) {
    return [];
  }
  // The first app alone: while it is on screen, one question is enough.
  const firstAnswer = await ask(first);

  if (firstAnswer === true) {
    return [first];
  }
  // The others together: once it left, the answer comes in one wait instead of one per app.
  const answers = [firstAnswer, ...(await Promise.all(rest.map(ask)))];
  const shown = order.find((_, index) => answers[index] === true);

  if (shown !== undefined) {
    return [shown];
  }

  return answers.includes(null) ? null : [];
}

// ---------- Between Calm TV and its watcher ----------

/** The watcher's message port, and the one where Calm TV hears its log. */
export const WATCHER_PORT = 'CalmTvHome.Watcher';
export const WATCHER_LOG_PORT = 'CalmTvHome.WatcherLog';
export const WATCHER_APP_ID = 'CalmTvHome.HomeWatcher';

/** An app Calm TV shows, that the watcher may follow on screen. */
export interface KnownApp {
  id: string;
  name: string;
}

/** What Calm TV tells its watcher. */
export type WatcherMessage =
  | { type: 'away'; away: Away | { reason: 'app'; appId: string; name: string } }
  | { type: 'enabled'; on: boolean }
  /** The apps of the home row: on screen, they are left alone, however they were opened. */
  | { type: 'known'; apps: KnownApp[] };

/** Message ports carry key-value pairs: the whole message goes as JSON under one key. */
export const encodeMessage = (message: WatcherMessage) => [
  { key: 'message', value: JSON.stringify(message) },
];

export function decodeMessage(
  data: readonly { key: string; value: unknown }[],
): WatcherMessage | null {
  const value = data.find((pair) => pair.key === 'message')?.value;

  if (typeof value !== 'string') {
    return null;
  }
  try {
    const message = JSON.parse(value) as Partial<WatcherMessage> | null;

    return message && ['away', 'enabled', 'known'].includes(String(message.type))
      ? (message as WatcherMessage)
      : null;
  } catch {
    return null;
  }
}

/**
 * The IDs the TV's local API may know an app by, best first: its store ID when known, its app ID, then
 * its package ID. The store ID comes first: the Q68C knows YouTube by its package ID too, but says it is
 * on screen only under its store ID.
 */
export function localApiIds(app: KnownApp, storeId: string | undefined): string[] {
  // A web app's ID is its package ID (ten characters), a dot and a name.
  const packageId = /^([0-9A-Za-z]{10})\./.exec(app.id)?.[1];

  return [...new Set([...(storeId ? [storeId] : []), app.id, ...(packageId ? [packageId] : [])])];
}

/** How long to wait before the next poll: shorter while Calm TV's absence is being confirmed. */
export function nextPollIn(state: WatcherState): number {
  return state.goneSince === null ? POLL_MS : CONFIRM_POLL_MS;
}
