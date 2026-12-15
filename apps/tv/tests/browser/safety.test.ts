import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import { type SafetyNet, describeError, installSafetyNet, MAX_ERRORS } from '../../src/safety.ts';

/** The net installed by the running test, removed after it. */
let current: SafetyNet | null = null;

const install = (options: { exit?: () => void; timeoutMs?: number } = {}) => {
  const reload = vi.fn();

  const net = installSafetyNet({ reload, language: 'en', timeoutMs: 60_000, ...options });

  current = net;

  return { net, reload };
};
const screen = () => document.querySelector<HTMLElement>('.failsafe');
const focusedAction = () => screen()?.querySelector<HTMLElement>('.focused')?.dataset.action;

afterEach(() => {
  vi.useRealTimers();
  current?.destroy();
  current = null;
});

describe('safety net', () => {
  // The boot's time limit runs on fake timers: the test moves time on instead of waiting for it.
  it('shows nothing while the boot goes well', () => {
    vi.useFakeTimers();
    const { net } = install({ timeoutMs: 50 });

    net.booted();
    vi.advanceTimersByTime(100);
    expect(screen()).toBeNull();
    expect(net.failed).toBe(false);
  });

  it('shows the fallback screen when the boot takes too long', () => {
    vi.useFakeTimers();
    const { net } = install({ timeoutMs: 50 });

    vi.advanceTimersByTime(100);
    expect(net.failed).toBe(true);
    expect(screen()?.textContent).toContain('Calm TV ran into a problem');
    expect(screen()?.textContent).toContain('boot not finished');
  });

  it('retries with OK, and quits with → then OK on the TV', async () => {
    const exit = vi.fn();
    const { net, reload } = install({ exit });

    net.fail(new Error('boom'));
    expect(focusedAction()).toBe('retry');
    await userEvent.keyboard('{Enter}');
    expect(reload).toHaveBeenCalledOnce();
    await userEvent.keyboard('{ArrowRight}');
    expect(focusedAction()).toBe('quit');
    await userEvent.keyboard('{Enter}');
    expect(exit).toHaveBeenCalledOnce();
  });

  it('quits with Back on the TV', async () => {
    const exit = vi.fn();
    const { net } = install({ exit });

    net.fail('boom');
    await userEvent.keyboard('{Escape}');
    expect(exit).toHaveBeenCalledOnce();
  });

  it('offers only "Try again" outside a TV', () => {
    const { net } = install();

    net.fail('boom');
    expect([...(screen()?.querySelectorAll('button') ?? [])].map((b) => b.dataset.action)).toEqual([
      'retry',
    ]);
  });

  it('keeps the keys away from the app while it is shown', async () => {
    const appKeys = vi.fn();

    window.addEventListener('keydown', appKeys);
    const { net } = install();

    net.fail('boom');
    await userEvent.keyboard('{ArrowLeft}{ArrowRight}');
    window.removeEventListener('keydown', appKeys);
    expect(appKeys).not.toHaveBeenCalled();
  });

  it('only records the errors that happen after the boot', () => {
    const { net } = install();

    net.booted();
    window.dispatchEvent(new ErrorEvent('error', { error: new TypeError('late') }));
    window.dispatchEvent(
      new PromiseRejectionEvent('unhandledrejection', {
        promise: Promise.resolve(),
        reason: 'no network',
      }),
    );
    expect(screen()).toBeNull();
    expect(net.errors.map((error) => error.message)).toEqual(['TypeError: late', 'no network']);
  });

  it(`keeps the last ${MAX_ERRORS} errors`, () => {
    const { net } = install();

    net.booted();
    for (let i = 0; i < MAX_ERRORS + 3; i++) {
      window.dispatchEvent(new ErrorEvent('error', { message: `error ${i}` }));
    }
    expect(net.errors).toHaveLength(MAX_ERRORS);
    expect(net.errors[0]?.message).toBe('error 3');
  });
});

describe('describeError', () => {
  it('describes anything thrown on one line', () => {
    expect(describeError(new RangeError('out'))).toBe('RangeError: out');
    expect(describeError('text')).toBe('text');
    expect(describeError({ code: 7 })).toBe('{"code":7}');
    expect(describeError(undefined)).toBe('undefined');
  });
});
