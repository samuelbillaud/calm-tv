import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import { FRAME_MS } from '../../src/lib/stats.ts';
import { type Metrics, createMetrics, PAUSE_MS, SAMPLE_AFTER_MS } from '../../src/metrics.ts';
import { $, mount, wait } from './mount.ts';

const NOON = '2026-06-21T10:00:00Z';

let current: Metrics | null = null;

/** A window whose frames come only when the test asks, each `ms` after the previous one. */
const fakeFrames = () => {
  let now = 0;
  let pending: FrameRequestCallback | null = null;
  const events = { addEventListener: () => {}, removeEventListener: () => {} };
  const target = {
    ...events,
    document: events,
    performance: { now: () => now, mark: () => {} },
    requestAnimationFrame: (callback: FrameRequestCallback) => {
      pending = callback;

      return 1;
    },
    cancelAnimationFrame: () => {
      pending = null;
    },
    setTimeout: () => 0,
  } as unknown as Window;

  return {
    target,
    frame(ms: number) {
      now += ms;
      const callback = pending;

      pending = null;
      callback?.(now);
    },
  };
};

const start = () => {
  const metrics = createMetrics();

  current = metrics;

  return metrics;
};

afterEach(() => {
  current?.destroy();
  current = null;
});

describe('metrics', () => {
  it('records each start-up milestone once, in order', async () => {
    const metrics = start();

    metrics.mark('script');
    await wait(20);
    metrics.mark('ready');
    metrics.mark('ready');
    const { boot } = metrics.snapshot();

    expect(boot.script).toBeDefined();
    expect(boot.ready).toBeGreaterThanOrEqual((boot.script ?? 0) + 15);
    expect(performance.getEntriesByName('calm-tv:ready')).not.toHaveLength(0);
  });

  it('measures the time from a key to the next frame', async () => {
    const metrics = start();

    await userEvent.keyboard('{ArrowRight}');
    await wait(100);
    const { keyToFrame } = metrics.snapshot();

    expect(keyToFrame?.count).toBe(1);
    expect(keyToFrame?.median).toBeGreaterThan(0);
    expect(keyToFrame?.median).toBeLessThan(100);
  });

  it('measures from the last key to a launch, once', async () => {
    const metrics = start();

    metrics.launched();
    expect(metrics.snapshot().keyToLaunch).toBeNull();
    await userEvent.keyboard('{Enter}');
    metrics.launched();
    metrics.launched();
    expect(metrics.snapshot().keyToLaunch?.count).toBe(1);
  });

  it('samples the frames until shortly after the boot, then stops', async () => {
    const metrics = start();

    await wait(200);
    metrics.mark('ready');
    await wait(SAMPLE_AFTER_MS + 200);
    const sampled = metrics.snapshot().frames?.frames ?? 0;

    expect(sampled).toBeGreaterThan(10);
    await wait(300);
    expect(metrics.snapshot().frames?.frames).toBe(sampled);
  });

  it('does not count a pause as dropped frames', () => {
    // A fake frame clock: real frames depend on the machine, and a loaded CI runner drops some of its own.
    const clock = fakeFrames();
    const metrics = createMetrics(clock.target);

    for (let index = 0; index < 10; index++) {
      clock.frame(FRAME_MS);
    }
    clock.frame(PAUSE_MS + 100); // the engine was busy elsewhere: no frame for over a second
    for (let index = 0; index < 10; index++) {
      clock.frame(FRAME_MS);
    }
    metrics.mark('ready');

    expect(metrics.snapshot().frames).toMatchObject({ frames: 19, dropped: 0 });
    metrics.destroy();
  });

  it('samples again for a moment after a key', async () => {
    const metrics = start();

    metrics.mark('ready');
    await wait(SAMPLE_AFTER_MS + 200);
    const before = metrics.snapshot().frames?.frames ?? 0;

    await userEvent.keyboard('{ArrowLeft}');
    await wait(300);
    expect(metrics.snapshot().frames?.frames).toBeGreaterThan(before);
  });
});

describe('about & diagnostics', () => {
  it('shows the measures and the recorded errors, newest first', async () => {
    const metrics = start();

    metrics.mark('script');
    metrics.mark('platform');
    metrics.mark('started');
    metrics.mark('ready');
    await mount({
      time: NOON,
      metrics,
      errors: () => [
        { at: 1200, message: 'TypeError: first' },
        { at: 3400, message: 'Error: second' },
      ],
    });
    // Settings › Customise home screen › About & diagnostics (its last row).
    await userEvent.keyboard('{ArrowUp}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}');
    await wait(50);
    await userEvent.keyboard('{Enter}');
    await wait(50);
    await userEvent.keyboard('{ArrowDown}'.repeat(12));
    await userEvent.keyboard('{Enter}');
    await wait(100);
    const panel = $('[data-popover="about"]').textContent ?? '';

    expect(panel).toContain('Performance');
    expect(panel).toMatch(/Start-up\d+ ms \(platform \d+, interface \d+\)/);
    expect(panel).toMatch(/Response to a keymedian \d+ ms · p95 \d+ ms · \d+ samples/);
    expect(panel).toContain('Errors2');
    expect(panel.indexOf('Error: second')).toBeLessThan(panel.indexOf('TypeError: first'));
  });

  it('says when nothing went wrong', async () => {
    await mount({ time: NOON });
    await userEvent.keyboard('{ArrowUp}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}');
    await wait(50);
    await userEvent.keyboard('{Enter}');
    await wait(50);
    await userEvent.keyboard('{ArrowDown}'.repeat(12));
    await userEvent.keyboard('{Enter}');
    await wait(100);
    const panel = $('[data-popover="about"]').textContent ?? '';

    expect(panel).not.toContain('Performance');
    expect(panel).toContain('ErrorsNone');
  });
});
