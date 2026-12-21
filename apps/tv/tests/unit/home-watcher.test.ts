import { describe, expect, it } from 'vitest';

import {
  type WatcherInput,
  type WatcherState,
  askOrder,
  CONFIRM_POLL_MS,
  decodeMessage,
  encodeMessage,
  firstShown,
  GONE_FOR_MS,
  initialWatcher,
  LAUNCH_GRACE_MS,
  localApiIds,
  MAX_BRING_BACKS,
  needsApps,
  nextPollIn,
  POLL_MS,
  watch,
} from '../../src/lib/home-watcher.ts';

const poll = (
  at: number,
  calmVisible: boolean | null,
  visibleApps: string[] | null = [],
): WatcherInput => ({
  type: 'poll',
  at,
  calmVisible,
  visibleApps,
});

/** Plays the inputs in order; returns the last state and every action, with its time. */
function play(inputs: WatcherInput[], state: WatcherState = initialWatcher(true)) {
  const actions: number[] = [];
  let current = state;

  for (const input of inputs) {
    const step = watch(current, input);

    current = step.state;
    if (step.action === 'bringBack') {
      actions.push(input.at);
    }
  }

  return { state: current, actions };
}

describe('Home watcher', () => {
  it('brings Calm TV back when it leaves without a word (Home pressed)', () => {
    const { actions } = play([
      poll(0, true),
      poll(500, false),
      poll(1000, false),
      poll(1800, false),
    ]);

    expect(actions).toEqual([1800]);
  });

  it('waits a little: a moment off screen is not Home', () => {
    const { actions } = play([poll(0, true), poll(500, false), poll(500 + GONE_FOR_MS - 1, false)]);

    expect(actions).toEqual([]);
  });

  it('never acts before it has seen Calm TV on screen', () => {
    expect(play([poll(0, false), poll(5000, false), poll(10_000, false)]).actions).toEqual([]);
  });

  it('never acts without an answer from the TV', () => {
    expect(play([poll(0, true), poll(500, null), poll(5000, null)]).actions).toEqual([]);
  });

  it('never acts when switched off', () => {
    expect(
      play([poll(0, true), poll(500, false), poll(5000, false)], initialWatcher(false)).actions,
    ).toEqual([]);
  });

  it('lets an app launched from Calm TV start, and stay', () => {
    const { actions } = play([
      poll(0, true),
      { type: 'away', at: 100, away: { reason: 'app', appId: 'netflix' } },
      poll(1000, false),
      poll(LAUNCH_GRACE_MS - 1, false),
      poll(LAUNCH_GRACE_MS + 1000, false, ['netflix']),
      poll(LAUNCH_GRACE_MS + 60_000, false, ['netflix']),
    ]);

    expect(actions).toEqual([]);
  });

  it('brings Calm TV back when Home is pressed in that app', () => {
    const { actions } = play([
      poll(0, true),
      { type: 'away', at: 100, away: { reason: 'app', appId: 'netflix' } },
      poll(3000, false, ['netflix']),
      poll(60_000, false),
      poll(60_000 + GONE_FOR_MS, false),
    ]);

    expect(actions).toEqual([60_000 + GONE_FOR_MS]);
  });

  it('stands down for an app it never sees on screen, until Calm TV shows again', () => {
    // On the TV, YouTube was on screen but never seen as such: the watcher must not pull the user
    // out of it.
    const { actions, state } = play([
      poll(0, true),
      { type: 'away', at: 0, away: { reason: 'app', appId: 'youtube' } },
      poll(1000, false),
      poll(LAUNCH_GRACE_MS, false),
      poll(LAUNCH_GRACE_MS + GONE_FOR_MS, false),
      poll(600_000, false),
    ]);

    expect(actions).toEqual([]);
    expect(state.away?.reason).toBe('untracked');
    expect(
      play([poll(700_000, true), poll(701_000, false), poll(701_000 + GONE_FOR_MS, false)], state)
        .actions,
    ).toEqual([701_000 + GONE_FOR_MS]);
  });

  it('never acts when the apps did not answer: one of them may be on screen', () => {
    const { actions } = play([
      poll(0, true),
      { type: 'away', at: 100, away: { reason: 'app', appId: 'youtube' } },
      poll(3000, false, ['youtube']),
      poll(60_000, false, null),
      poll(60_000 + GONE_FOR_MS, false, null),
      poll(60_000 + 10 * GONE_FOR_MS, false, null),
    ]);

    expect(actions).toEqual([]);
  });

  it('starts counting again after an unanswered poll', () => {
    const { actions } = play([
      poll(0, true),
      poll(500, false),
      poll(1000, false, null),
      poll(1500, false),
      poll(1500 + GONE_FOR_MS - 1, false),
    ]);

    expect(actions).toEqual([]);
  });

  it('stands down for a source, Samsung home or an app it cannot follow, until Calm TV shows again', () => {
    for (const reason of ['source', 'samsung', 'untracked'] as const) {
      const { actions } = play([
        poll(0, true),
        { type: 'away', at: 100, away: { reason } },
        poll(1000, false),
        poll(600_000, false),
        poll(700_000, true),
        poll(701_000, false),
        poll(701_000 + GONE_FOR_MS, false),
      ]);

      expect(actions).toEqual([701_000 + GONE_FOR_MS]);
    }
  });

  it('leaves alone any app it knows on screen, launched from elsewhere', () => {
    expect(
      play([poll(0, true), poll(500, false, ['youtube']), poll(9000, false, ['youtube'])]).actions,
    ).toEqual([]);
  });

  it('acts once per press: it waits for Calm TV to show again', () => {
    const { actions } = play([
      poll(0, true),
      poll(500, false),
      poll(2000, false),
      poll(3000, false),
      poll(9000, false),
    ]);

    expect(actions).toEqual([2000]);
  });

  it('switches itself off when it keeps bringing Calm TV back', () => {
    const inputs: WatcherInput[] = [];

    for (let i = 0; i <= MAX_BRING_BACKS; i += 1) {
      const t = i * 5000;

      inputs.push(poll(t, true), poll(t + 100, false), poll(t + 100 + GONE_FOR_MS, false));
    }
    const { actions, state } = play(inputs);

    expect(actions).toHaveLength(MAX_BRING_BACKS);
    expect(state.enabled).toBe(false);
  });
});

describe('watcher messages', () => {
  it('go through a message port and back', () => {
    const message = { type: 'away', away: { reason: 'samsung' } } as const;

    expect(decodeMessage(encodeMessage(message))).toEqual(message);
  });

  it('ignore anything else', () => {
    expect(decodeMessage([{ key: 'message', value: '{"type":"launch"}' }])).toBeNull();
    expect(decodeMessage([{ key: 'message', value: 'not json' }])).toBeNull();
    expect(decodeMessage([{ key: 'other', value: '{}' }])).toBeNull();
  });
});

describe('localApiIds', () => {
  it('tries the store ID first, then the app ID and its package', () => {
    expect(localApiIds({ id: 'org.tizen.netflix-app', name: 'Netflix' }, '3201907018807')).toEqual([
      '3201907018807',
      'org.tizen.netflix-app',
    ]);
    // On the Q68C, YouTube's package ID is known but never says it is on screen.
    expect(localApiIds({ id: '9Ur5IzDKqV.TizenYouTube', name: 'YouTube' }, '111299001912')).toEqual(
      ['111299001912', '9Ur5IzDKqV.TizenYouTube', '9Ur5IzDKqV'],
    );
    expect(localApiIds({ id: 'znCs95n93Q.OqeeTV', name: 'Free TV' }, undefined)).toEqual([
      'znCs95n93Q.OqeeTV',
      'znCs95n93Q',
    ]);
  });
});

describe('what the watcher asks the TV', () => {
  it('asks only about Calm TV while it is on screen, or when the watcher cannot act', () => {
    const shown = play([poll(0, true)]).state;
    const gone = play([poll(0, true), poll(500, false)]).state;
    const standingDown = play([
      poll(0, true),
      { type: 'away', at: 100, away: { reason: 'samsung' } },
      poll(500, false),
    ]).state;

    expect(needsApps(initialWatcher(true))).toBe(false);
    expect(needsApps(shown)).toBe(false);
    expect(needsApps(gone)).toBe(true);
    expect(needsApps(standingDown)).toBe(false);
    expect(needsApps({ ...gone, enabled: false })).toBe(false);
  });

  it('asks first about the app launched, then the one last seen, then the others', () => {
    const away = { reason: 'app' as const, appId: 'netflix', at: 0, appSeen: false };

    expect(askOrder(['a', 'netflix', 'b'], away, 'b')).toEqual(['netflix', 'b', 'a']);
    expect(askOrder(['a', 'b'], null, null)).toEqual(['a', 'b']);
  });

  it('asks only the first app while it is on screen', async () => {
    const asked: string[] = [];
    const shown = await firstShown(['a', 'b', 'c'], (id) => {
      asked.push(id);

      return Promise.resolve(id === 'a');
    });

    expect(shown).toEqual(['a']);
    expect(asked).toEqual(['a']);
  });

  it('then asks the others together, and keeps the first one shown in order', async () => {
    let waiting = 0;
    let most = 0;
    const shown = await firstShown(['a', 'b', 'c', 'd'], async (id) => {
      waiting += 1;
      most = Math.max(most, waiting);
      await Promise.resolve();
      waiting -= 1;

      return id === 'c' || id === 'd';
    });

    expect(shown).toEqual(['c']);
    expect(most).toBe(3);
    expect(await firstShown([], () => Promise.resolve(true))).toEqual([]);
  });

  it('polls faster while the absence of Calm TV is being confirmed', () => {
    const shown = play([poll(0, true)]).state;
    const confirming = play([poll(0, true), poll(500, false)]).state;

    expect(nextPollIn(shown)).toBe(POLL_MS);
    expect(nextPollIn(confirming)).toBe(CONFIRM_POLL_MS);
  });

  it('knows nothing when an app did not answer and none was found on screen', async () => {
    const answers: Record<string, boolean | null> = { a: false, b: null, c: false };

    expect(await firstShown(['a', 'b', 'c'], (id) => Promise.resolve(answers[id] ?? null))).toBe(
      null,
    );
    expect(await firstShown(['b', 'c', 'a'], () => Promise.resolve(false))).toEqual([]);
    expect(await firstShown(['b', 'a'], (id) => Promise.resolve(id === 'a' ? true : null))).toEqual(
      ['a'],
    );
  });
});
