import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import { $$, mount } from './mount.ts';

const NOON = '2026-06-21T10:00:00Z';

const rowIds = () => $$('#row .cell').map((cell) => cell.dataset.id ?? cell.dataset.kind);

describe('start', () => {
  it('shows the saved favourites, in their order, and fills Applications next', async () => {
    await mount({
      time: NOON,
      prefs: { favorites: ['demo.netflix', 'demo.missing', 'demo.youtube'] },
    });

    expect(rowIds()).toEqual(['demo.netflix', 'demo.youtube', 'launcher']);
    await expect.poll(() => $$('#launchpad .lgrid .cell').length).toBeGreaterThan(2);
  });

  it('finds the default favourites in the whole list when none are saved', async () => {
    await mount({ time: NOON });

    expect(rowIds()).toContain('demo.freetv');
  });

  it('builds Applications once, not at every opening', async () => {
    await mount({ time: NOON, prefs: { favorites: ['demo.netflix'] } });
    await expect.poll(() => $$('#launchpad .lgrid .cell').length).toBeGreaterThan(2);
    const first = $$('#launchpad .lgrid .cell')[0];

    await userEvent.keyboard('{ArrowRight}{Enter}');
    await expect.poll(() => $$('#launchpad.show').length).toBe(1);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => $$('#launchpad.show').length).toBe(0);
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => $$('#launchpad.show').length).toBe(1);

    expect($$('#launchpad .lgrid .cell')[0]).toBe(first);
  });
});
