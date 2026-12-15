import { describe, expect, it } from 'vitest';

import { createTile } from '../../src/home/tiles.ts';
import { wait } from './mount.ts';

describe('app tiles', () => {
  it("show the TV's icon when it loads", () => {
    const cell = createTile('app', {
      id: 'a',
      name: 'App',
      icon: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=',
    });

    expect(cell.querySelector('.face img.icon')).not.toBeNull();
  });

  it("draw the app's name when its icon cannot be loaded", async () => {
    const cell = createTile('app', { id: 'a', name: 'Prime Video', icon: '/missing-icon.png' });

    document.body.appendChild(cell);
    await wait(300);
    expect(cell.querySelector('.face img')).toBeNull();
    expect(cell.querySelector('.face .word')?.textContent).toBe('Prime Video');
    cell.remove();
  });

  it("draw Calm TV's own face when the app has one, without loading any icon", () => {
    const face = { background: '#0f1b2d', text: 'prime', caption: 'VIDEO', fontSize: 36 };
    const cell = createTile('app', { id: 'a', name: 'Prime Video', icon: null, face });

    expect(cell.querySelector('.face img')).toBeNull();
    expect(cell.querySelector('.face .word')?.textContent).toBe('primeVIDEO');
  });
});
