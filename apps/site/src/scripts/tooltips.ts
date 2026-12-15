/**
 * Tooltips for buttons that only show an icon, run by Zag (https://zagjs.com): put the label in `data-tooltip`, and
 * in `aria-label`, which still names the button without JavaScript. Opened at once on keyboard focus, after a short
 * wait on hover; Escape closes them (WCAG 1.4.13). `data-tooltip-narrow` keeps a tooltip to narrow screens, where
 * the label it repeats is hidden.
 *
 * A trigger may also belong to another Zag machine (tabs, toggle group): the tooltip then only adds its events and
 * `aria-describedby`, and finds the trigger by its id, which the markup sets so both machines agree on it.
 */

import * as tooltip from '@zag-js/tooltip';
import { normalizeProps, spreadProps, VanillaMachine } from '@zag-js/vanilla';

const attached = new WeakSet<HTMLElement>();

/**
 * The trigger props a tooltip may set without overriding another machine's: its events and its description. Focus
 * is left out: Zag misses focus moved by arrow keys, so `attach` opens on the browser's own `:focus-visible`.
 */
const own = (props: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(props).filter(
      ([key]) => (key.startsWith('on') && key !== 'onFocus') || key === 'aria-describedby',
    ),
  );
let count = 0;

function attach(trigger: HTMLElement) {
  if (attached.has(trigger)) {
    return;
  }

  attached.add(trigger);
  count += 1;

  const id = `tooltip-${count}`;
  const positioner = document.createElement('div');
  const content = document.createElement('div');

  trigger.id ||= `${id}-trigger`;
  content.className = 'tooltip';
  content.textContent = trigger.dataset.tooltip ?? '';
  content.toggleAttribute('data-narrow', trigger.hasAttribute('data-tooltip-narrow'));
  positioner.append(content);
  document.body.append(positioner);

  const machine = new VanillaMachine(tooltip.machine, {
    id,
    ids: { trigger: trigger.id },
    openDelay: 500,
    closeDelay: 0,
    positioning: { placement: 'bottom', gutter: 8 },
  });

  const render = () => {
    const api = tooltip.connect(machine.service, normalizeProps);

    spreadProps(trigger, own(api.getTriggerProps()), id);
    spreadProps(positioner, api.getPositionerProps(), id);
    spreadProps(content, api.getContentProps(), id);
  };

  // A frame later: the tooltip left by the previous focus clears Zag's shared state as it closes.
  trigger.addEventListener('focus', () => {
    requestAnimationFrame(() => {
      if (document.activeElement === trigger && trigger.matches(':focus-visible')) {
        tooltip.connect(machine.service, normalizeProps).setOpen(true);
      }
    });
  });

  machine.subscribe(render);
  machine.start();
  render();
}

/** Attaches a tooltip to every `[data-tooltip]` inside `root`, once each. */
export function attachTooltips(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-tooltip]').forEach(attach);
}
