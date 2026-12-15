import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import { $, $$, focusedApp, mount, wait } from './mount.ts';

const NOON = '2026-06-21T10:00:00Z';

const openSettings = async () => {
  await userEvent.keyboard('{ArrowUp}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}');
  await wait(50);
};

// Not `$`: it throws when nothing matches, and the popover is expected to close.
const openPopover = () =>
  document.querySelector<HTMLElement>('[data-popover]:not(.closing)')?.dataset.popover;

const longPressOk = async () => {
  await userEvent.keyboard('{Enter>}');
  await wait(700);
  await userEvent.keyboard('{/Enter}');
};

describe('home screen', () => {
  it('selects the first favourite app once booted, with its tooltip', async () => {
    await mount({ time: NOON });
    expect(focusedApp()).toBe('demo.freetv');
    expect($$('#row .cell').map((cell) => cell.dataset.id ?? cell.dataset.kind)).toEqual([
      'demo.freetv',
      'demo.youtube',
      'demo.netflix',
      'demo.primevideo',
      'launcher',
    ]);
  });

  it('moves along the row and stops at the edges', async () => {
    await mount({ time: NOON });
    await userEvent.keyboard('{ArrowLeft}');
    expect(focusedApp()).toBe('demo.freetv');
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(focusedApp()).toBe('demo.netflix');
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(focusedApp()).toBe('launcher');
  });

  it('goes up to the nearest top bar button, and back down', async () => {
    await mount({ time: NOON });
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowUp}');
    expect($('.topbar .btn.focused').id).toBe('btn-wifi');
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowDown}');
    expect(focusedApp()).toBe('launcher');
  });
});

/** The opacity of the selected tile's name. */
const nameShown = () => getComputedStyle($('#row .cell.focused .tip')).opacity;

describe('popovers', () => {
  it('opens the settings, then "Customise home screen" first', async () => {
    await mount({ time: NOON });
    await openSettings();
    expect(openPopover()).toBe('settings');
    expect($('[data-popover] .prow.focused').textContent).toContain('Customise home screen');
    await userEvent.keyboard('{Enter}');
    await wait(50);
    expect(openPopover()).toBe('customize');
  });

  it('goes back to the parent popover, then closes with ↑ on the first row', async () => {
    await mount({ time: NOON });
    await openSettings();
    await userEvent.keyboard('{Enter}');
    await wait(50);
    await userEvent.keyboard('{Escape}');
    await wait(50);
    expect(openPopover()).toBe('settings');
    await userEvent.keyboard('{ArrowUp}');
    await wait(250);
    expect(openPopover()).toBeFalsy();
    expect($('.topbar .btn.focused').id).toBe('btn-settings');
  });

  it('goes back to the parent popover with ↑ on the first row, named above the title', async () => {
    await mount({ time: NOON });
    await openSettings();
    await userEvent.keyboard('{Enter}');
    await wait(50);
    expect(openPopover()).toBe('customize');
    expect($('[data-popover] .back').textContent).toBe('Settings');
    await userEvent.keyboard('{ArrowUp}');
    await wait(50);
    expect(openPopover()).toBe('settings');
    expect($('[data-popover] .prow.focused').textContent).toContain('Customise home screen');
  });

  it('is right-aligned with its button', async () => {
    await mount({ time: NOON });
    await openSettings();
    const panel = $('[data-popover] .panel').getBoundingClientRect();
    const button = $('#btn-settings').getBoundingClientRect();

    expect(Math.abs(panel.right - button.right)).toBeLessThan(12);
    expect(panel.top).toBeGreaterThan(button.bottom);
  });

  it('changes a setting with ← → and saves it', async () => {
    const { saved } = await mount({ time: NOON });

    await openSettings();
    await userEvent.keyboard('{Enter}');
    await wait(50);
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    expect(saved().scene).toBe('desert');
  });

  it('hides the name of the selected app when the option is off', async () => {
    const { saved } = await mount({ time: NOON });

    await wait(300);
    expect(nameShown()).toBe('1');
    await openSettings();
    await userEvent.keyboard('{Enter}');
    await wait(50);
    // Real sky, landscape, focus style, focus size, then the app names.
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
    expect($('[data-popover] .prow.focused').textContent).toContain('Name of the selected app');
    await userEvent.keyboard('{Enter}');
    expect(saved().appNames).toBe(false);
    // Back home, on a tile: its name stays hidden.
    await userEvent.keyboard('{Escape}');
    await wait(50);
    await userEvent.keyboard('{Escape}');
    await wait(250);
    await userEvent.keyboard('{ArrowDown}');
    await wait(300);
    expect(nameShown()).toBe('0');
  });
});

/** The section titles of the Launchpad, and the apps of one section. */
const titles = () => $$('#launchpad h3').map((title) => title.textContent);
const ids = (section: number) =>
  $$(`#launchpad section:nth-child(${section}) .cell`).map((cell) => cell.dataset.id);

describe('reorder mode', () => {
  it('moves an app with a long press, OK, then →', async () => {
    const { saved } = await mount({ time: NOON });

    await longPressOk();
    expect($('#tv').classList.contains('editing')).toBe(true);
    await userEvent.keyboard('{Enter}{ArrowRight}{Enter}{Escape}');
    expect(saved().favorites).toEqual([
      'demo.youtube',
      'demo.freetv',
      'demo.netflix',
      'demo.primevideo',
    ]);
    expect($('#tv').classList.contains('editing')).toBe(false);
  });

  it('adds an app to the home screen from the Launchpad', async () => {
    const { saved } = await mount({ time: NOON });

    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}');
    expect($('#launchpad').classList.contains('show')).toBe(true);
    await longPressOk();
    await userEvent.keyboard('{ArrowDown}{Enter}'); // TF1+, the first of the other apps
    expect(saved().favorites).toContain('demo.tf1');
    expect($$('#row .cell')).toHaveLength(6);
  });

  it('lists the favourites first, then the other apps, and moves an added app there', async () => {
    await mount({ time: NOON });

    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}');
    expect(titles()).toEqual(['Favourites', 'Other apps']);
    expect(ids(1)).toEqual(['demo.freetv', 'demo.youtube', 'demo.netflix', 'demo.primevideo']);
    expect(ids(2)[0]).toBe('demo.tf1');

    await longPressOk();
    await userEvent.keyboard('{ArrowDown}{Enter}{Escape}'); // add TF1+, then done
    expect(ids(1)).toContain('demo.tf1');
    expect(ids(2)).not.toContain('demo.tf1');
    expect($('#launchpad .cell.focused').dataset.id).toBe('demo.tf1');
  });
});

describe('app launch', () => {
  it('expands the app and comes back home with Back', async () => {
    const { app } = await mount({ time: NOON });

    await userEvent.keyboard('{Enter}');
    expect(app.screen).toBe('launch');
    expect($('#launch').classList.contains('show')).toBe(true);
    await userEvent.keyboard('{Escape}');
    expect(app.screen).toBe('home');
    expect(focusedApp()).toBe('demo.freetv');
  });
});
