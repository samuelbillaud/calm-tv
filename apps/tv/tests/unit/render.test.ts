import { describe, expect, it } from 'vitest';

import { summarizeRender } from '../../src/lib/render.ts';

describe('summarizeRender', () => {
  const boot = {
    script: 40,
    platform: 60,
    painted: 800,
    started: 900,
    ready: 2200,
    apps: undefined,
  };

  it('tags each long task with the start-up step it fell in', () => {
    const { longTasks } = summarizeRender(
      [
        { at: 10, ms: 80 },
        { at: 850, ms: 120 },
        { at: 2500, ms: 60 },
      ],
      [],
      boot,
    );

    expect(longTasks.map((task) => task.after)).toEqual(['before', 'painted', 'ready']);
  });

  it('keeps only the late frames, and adds up the time they lost per step', () => {
    const { lateFrames, lostByStep } = summarizeRender(
      [],
      [
        { at: 1000, ms: 17 },
        { at: 1017, ms: 50 },
        { at: 1067, ms: 100 },
        { at: 2300, ms: 34 },
      ],
      boot,
    );

    expect(lateFrames).toHaveLength(3);
    expect(lostByStep).toEqual({ started: 116, ready: 17 });
  });

  it('leaves out the marks that never came, and sorts the others', () => {
    expect(Object.keys(summarizeRender([], [], boot).marks)).toEqual([
      'script',
      'platform',
      'painted',
      'started',
      'ready',
    ]);
  });
});
