import { describe, expect, it } from 'vitest';

import { playRun } from '../../src/perf.ts';
import { $, focusedApp, mount } from './mount.ts';

const NOON = '2026-06-21T10:00:00Z';

describe('perf scenarios of a report build', () => {
  it('opens and closes Applications from the row, never launching an app', async () => {
    await mount({ time: NOON });
    const style = document.head.appendChild(document.createElement('style'));
    let opened = 0;
    let fade = '';
    const observer = new MutationObserver(() => {
      if (
        $('#launchpad').classList.contains('show') &&
        !$('#launchpad').classList.contains('closing')
      ) {
        opened++;
        fade = getComputedStyle($('.lscroll'), '::after').backgroundImage;
      }
    });

    observer.observe($('#launchpad'), { attributeFilter: ['class'] });
    const intervals = await playRun(style, 'normal', 'launchpad');

    observer.disconnect();
    style.remove();
    expect(intervals?.length).toBeGreaterThan(0);
    expect(opened).toBe(3);
    expect(fade).toContain('linear-gradient');
    expect($('#launchpad').classList.contains('show')).toBe(false);
    expect(focusedApp()).toBe('launcher');
  }, 20_000);

  it('moves along the row and comes back to the first tile', async () => {
    await mount({ time: NOON });
    const style = document.head.appendChild(document.createElement('style'));

    const intervals = await playRun(style, 'normal', 'row');

    style.remove();
    expect(intervals?.length).toBeGreaterThan(0);
    expect(focusedApp()).toBe('demo.freetv');
  }, 20_000);

  it('opens each menu of the top bar and closes it, changing nothing', async () => {
    const { saved } = await mount({ time: NOON });
    const before = saved();
    const style = document.head.appendChild(document.createElement('style'));
    const opened = new Set<string>();
    const observer = new MutationObserver(() => {
      const menu = document.querySelector<HTMLElement>('[data-popover]:not(.closing)');

      if (menu?.dataset.popover) {
        opened.add(menu.dataset.popover);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
    const intervals = await playRun(style, 'normal', 'menus');

    observer.disconnect();
    style.remove();
    expect(intervals?.length).toBeGreaterThan(0);
    expect([...opened]).toEqual(['wifi', 'bluetooth', 'sources', 'settings']);
    expect(saved()).toEqual(before);
  }, 30_000);
});
