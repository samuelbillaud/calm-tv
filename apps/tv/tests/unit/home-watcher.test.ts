import { describe, expect, it } from 'vitest';

import {
  type WatcherInput,
  type WatcherState,
  decodeMessage,
  encodeMessage,
  GONE_FOR_MS,
  initialWatcher,
  LAUNCH_GRACE_MS,
  localApiIds,
  MAX_BRING_BACKS,
  watch,
} from '../../src/lib/home-watcher.ts';

const poll = (
  at: number,
  calmVisible: boolean | null,
  visibleApps: string[] = [],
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

  it('gives up on an app that never shows, after the grace', () => {
    const { actions } = play([
      poll(0, true),
      { type: 'away', at: 0, away: { reason: 'app', appId: 'broken' } },
      poll(LAUNCH_GRACE_MS, false),
      poll(LAUNCH_GRACE_MS + GONE_FOR_MS, false),
    ]);

    expect(actions).toEqual([LAUNCH_GRACE_MS + GONE_FOR_MS]);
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
  it('tries the app ID, its package, then its store ID', () => {
    expect(
      localApiIds({ id: 'org.tizen.netflix-app', name: 'Netflix' }, { Netflix: '3201907018807' }),
    ).toEqual(['org.tizen.netflix-app', '3201907018807']);
    expect(localApiIds({ id: 'znCs95n93Q.OqeeTV', name: 'Free TV' }, {})).toEqual([
      'znCs95n93Q.OqeeTV',
      'znCs95n93Q',
    ]);
  });
});
