/**
 * Popovers: small panels anchored under a top bar button (right edges aligned, no arrow, macOS style).
 *
 * Remote control:
 *   ↑ ↓           move between rows
 *   ← →           change the value of the row, or close and move to the next top bar button
 *   OK            activate the row
 *   Back          go back to the parent popover, or close
 *   ↑ (1st row)   the same: back to the parent popover, or close
 */

import type { Direction } from './navigation.ts';

import { layoutRect } from './geometry.ts';

export interface Row {
  el: HTMLElement;
  enter?: () => void;
  /** For rows with a value (← →). */
  adjust?: (delta: -1 | 1) => void;
}

export type RowItem = Row | HTMLElement;

export interface PopoverSpec<Id extends string> {
  id: Id;
  /** Top bar button the popover hangs from. */
  anchor: HTMLElement;
  /** Popover to return to with Back, and the row to focus there. */
  parent?: { id: Id; row: number };
  /** Header (title, icon, subtitle) as trusted markup. */
  header: () => string;
  /** Rows, built each time the popover opens so they show fresh values. */
  rows: () => RowItem[] | Promise<RowItem[]>;
}

export interface Popovers<Id extends string> {
  readonly active: Id | null;
  open(id: Id, row?: number): Promise<void>;
  /** Closes without animation of the focus (e.g. when the remote's Home is pressed). */
  close(): void;
  /** Handles a remote key. Returns the top bar direction to move to when the popover was left sideways. */
  handle(key: Direction | 'enter' | 'back'): { closed: boolean; move?: 'left' | 'right' };
  /** Re-renders the rows of the open popover, keeping the focus. */
  refresh(): Promise<void>;
}

const isRow = (item: RowItem): item is Row => !(item instanceof HTMLElement);

export function createPopovers<Id extends string>(
  stage: HTMLElement,
  container: HTMLElement,
  specs: readonly PopoverSpec<Id>[],
): Popovers<Id> {
  const byId = new Map(specs.map((spec) => [spec.id, spec]));
  let active: Id | null = null;
  let overlay: HTMLElement | null = null;
  let rows: Row[] = [];
  let index = 0;

  const focus = (i: number) => {
    index = Math.max(0, Math.min(rows.length - 1, i));
    rows.forEach((row, n) => row.el.classList.toggle('focused', n === index));
    reveal(index);
  };

  /**
   * Scrolls the rows so the focused one shows, computed here rather than with `scrollIntoView`,
   * which the TV's engine may not apply inside a container that hides its overflow. On the first
   * row, back to the very top, so what is above it (information that cannot be focused) shows
   * again; on the last one, to the very bottom.
   */
  const reveal = (i: number) => {
    const el = rows[i]?.el;
    const body = el?.parentElement;

    if (!el || !body) {
      return;
    }
    if (i === 0) {
      body.scrollTop = 0;
    } else if (i === rows.length - 1) {
      body.scrollTop = body.scrollHeight;
    } else if (el.offsetTop < body.scrollTop) {
      body.scrollTop = el.offsetTop;
    } else if (el.offsetTop + el.offsetHeight > body.scrollTop + body.clientHeight) {
      body.scrollTop = el.offsetTop + el.offsetHeight - body.clientHeight;
    }
  };

  const renderRows = async (spec: PopoverSpec<Id>, body: HTMLElement) => {
    const items = await spec.rows();

    // Closed while loading.
    if (active !== spec.id) {
      return;
    }
    body.replaceChildren(...items.map((item) => (isRow(item) ? item.el : item)));
    rows = items.filter(isRow);
  };

  const dismiss = (animated: boolean) => {
    const closing = overlay;

    active = null;
    overlay = null;
    rows = [];
    if (!closing) {
      return;
    }
    if (!animated) {
      closing.remove();

      return;
    }
    closing.classList.add('closing');
    window.setTimeout(() => closing.remove(), 200);
  };

  const api: Popovers<Id> = {
    get active() {
      return active;
    },

    async open(id, row = 0) {
      const spec = byId.get(id);

      if (!spec) {
        return;
      }
      dismiss(false);
      active = id;

      overlay = document.createElement('div');
      overlay.className = 'overlay sheet show';
      overlay.dataset.popover = id;
      const panel = document.createElement('div');

      panel.className = 'panel';
      panel.setAttribute('role', 'dialog');
      panel.innerHTML = spec.header();
      const body = document.createElement('div');

      body.className = 'rows';
      panel.appendChild(body);
      overlay.appendChild(panel);
      container.appendChild(overlay);

      // Right edge aligned with the button, just below it; grows from the button.
      const button = layoutRect(spec.anchor, stage);
      const left = Math.max(48, button.r - panel.offsetWidth);

      panel.style.left = `${left}px`;
      panel.style.top = `${button.b + 14}px`;
      // Its frosted background lines up with the sky behind it (see ui/frost.ts).
      panel.style.backgroundPosition = `0 0, ${-left}px ${-(button.b + 14)}px`;
      panel.style.transformOrigin = `${(button.l + button.r) / 2 - left}px 0`;

      await renderRows(spec, body);
      focus(row);
    },

    close() {
      dismiss(true);
    },

    async refresh() {
      const spec = active && byId.get(active);
      const body = overlay?.querySelector<HTMLElement>('.rows');

      if (!spec || !body) {
        return;
      }
      const keep = index;

      await renderRows(spec, body);
      focus(keep);
    },

    handle(key) {
      const spec = active && byId.get(active);

      if (!spec) {
        return { closed: true };
      }
      const row = rows[index];

      switch (key) {
        case 'down':
          focus(index + 1);

          return { closed: false };
        case 'up':
          if (index > 0) {
            focus(index - 1);

            return { closed: false };
          }
          // Above the first row is the way out: to the parent popover, shown above the title.
          if (spec.parent) {
            void api.open(spec.parent.id, spec.parent.row);

            return { closed: false };
          }
          dismiss(true);

          return { closed: true };
        case 'left':
        case 'right':
          if (row?.adjust) {
            row.adjust(key === 'left' ? -1 : 1);

            return { closed: false };
          }
          dismiss(true);

          return { closed: true, move: key };
        case 'enter':
          row?.enter?.();

          return { closed: active === null };
        case 'back':
          if (spec.parent) {
            void api.open(spec.parent.id, spec.parent.row);

            return { closed: false };
          }
          dismiss(true);

          return { closed: true };
      }
    },
  };

  return api;
}
