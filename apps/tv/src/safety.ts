/**
 * Safety net: whatever goes wrong, the user is never left in front of a frozen screen.
 *
 * Installed first, before the platform and the app:
 *   - the start fails (`fail`), or the boot does not finish in time → a fallback screen with
 *     "Try again" and, on the TV, "Quit Calm TV";
 *   - any other uncaught error is only recorded (`errors`, for the diagnostics): an error in a
 *     detail must never take down a home screen that works.
 *
 * The fallback screen depends on nothing else: inline styles (the stylesheets may be what failed),
 * its own keys (captured before the app's), and the strings of `src/i18n.ts`.
 */

import { setLanguage, t } from './i18n.ts';
import { type Action, actionOf } from './ui/keys.ts';

/** Time the boot has to select the first app before the fallback screen is shown. */
export const BOOT_TIMEOUT_MS = 15_000;
/** Errors kept for the diagnostics; older ones are dropped. */
export const MAX_ERRORS = 10;

export interface RecordedError {
  /** Milliseconds since the page started (`performance.now()`). */
  at: number;
  message: string;
}

export interface SafetyOptions {
  /** Reloads Calm TV ("Try again"). */
  reload: () => void;
  /** Closes Calm TV ("Quit"). Omitted outside a TV: the button is not shown. */
  exit?: () => void;
  timeoutMs?: number;
  /** Language tag of the fallback screen; defaults to the TV/browser language. */
  language?: string;
}

export interface SafetyNet {
  /** The first app is selected: from now on, errors are recorded, never fatal. */
  booted(): void;
  /** Shows the fallback screen (once). */
  fail(reason: unknown): void;
  /** Uncaught errors seen so far, oldest first. */
  readonly errors: readonly RecordedError[];
  readonly failed: boolean;
  destroy(): void;
}

export function installSafetyNet(options: SafetyOptions): SafetyNet {
  const errors: RecordedError[] = [];
  let failed = false;
  let screen: HTMLElement | null = null;
  let removeKeys: (() => void) | null = null;

  const record = (reason: unknown) => {
    errors.push({ at: Math.round(performance.now()), message: describeError(reason) });
    if (errors.length > MAX_ERRORS) {
      errors.shift();
    }
  };
  const onError = (event: ErrorEvent) => record(event.error ?? event.message);
  const onRejection = (event: PromiseRejectionEvent) => record(event.reason);
  const watchdog = window.setTimeout(() => {
    fail(new Error(`boot not finished after ${options.timeoutMs ?? BOOT_TIMEOUT_MS} ms`));
  }, options.timeoutMs ?? BOOT_TIMEOUT_MS);

  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);

  function fail(reason: unknown) {
    window.clearTimeout(watchdog);
    if (failed) {
      return;
    }
    failed = true;
    record(reason);
    try {
      setLanguage(options.language ?? navigator.language);
    } catch {
      // The document may be in any state: keep the current language.
    }
    const shown = showFallback(options, errors.at(-1)?.message ?? '');

    screen = shown.element;
    removeKeys = shown.removeKeys;
  }

  return {
    booted() {
      window.clearTimeout(watchdog);
    },
    fail,
    get errors() {
      return errors;
    },
    get failed() {
      return failed;
    },
    destroy() {
      window.clearTimeout(watchdog);
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
      removeKeys?.();
      screen?.remove();
    },
  };
}

/** A one-line description of anything thrown. */
export function describeError(reason: unknown): string {
  if (reason instanceof Error) {
    return `${reason.name}: ${reason.message}`;
  }
  if (typeof reason === 'string') {
    return reason;
  }
  try {
    return JSON.stringify(reason) ?? String(reason);
  } catch {
    return String(reason);
  }
}

function showFallback(
  options: SafetyOptions,
  detail: string,
): { element: HTMLElement; removeKeys: () => void } {
  const element = document.createElement('div');

  element.className = 'failsafe';
  element.setAttribute('role', 'alertdialog');
  element.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:2147483647',
    'display:flex',
    'flex-direction:column',
    'align-items:center',
    'justify-content:center',
    'gap:2.2vh',
    'background:#0d1220',
    'color:#f2f2f5',
    'font:400 2.6vh/1.4 system-ui,sans-serif',
    'text-align:center',
  ].join(';');

  const title = document.createElement('h1');

  title.textContent = t('failTitle');
  title.style.cssText = 'margin:0;font-size:4.4vh;font-weight:600';

  const hint = document.createElement('p');

  hint.textContent = t('failHint');
  hint.style.cssText = 'margin:0;opacity:.8';

  const buttons = document.createElement('div');

  buttons.style.cssText = 'display:flex;gap:2vw;margin-top:2vh';

  const actions: { button: HTMLButtonElement; run: () => void }[] = [
    { button: makeButton(t('failRetry'), 'retry'), run: options.reload },
  ];
  const { exit } = options;

  if (exit) {
    actions.push({ button: makeButton(t('failQuit'), 'quit'), run: exit });
  }
  actions.forEach(({ button }) => buttons.appendChild(button));

  const code = document.createElement('p');

  code.textContent = detail;
  code.className = 'failsafe-detail';
  code.style.cssText = 'margin:3vh 0 0;max-width:70vw;font-size:1.8vh;opacity:.45';

  element.append(title, hint, buttons, code);
  document.body.appendChild(element);

  let focused = 0;
  const paint = () =>
    actions.forEach(({ button }, index) => {
      const on = index === focused;

      button.classList.toggle('focused', on);
      button.style.background = on ? '#f2f2f5' : 'rgba(255,255,255,.12)';
      button.style.color = on ? '#0d1220' : '#f2f2f5';
    });
  const handle = (action: Action) => {
    if (action === 'left' || action === 'right') {
      focused = Math.min(Math.max(focused + (action === 'left' ? -1 : 1), 0), actions.length - 1);
      paint();
    } else if (action === 'enter') {
      actions[focused]?.run();
    } else if (action === 'back' && exit) {
      exit();
    }
  };
  // Capture phase, on window: the app's own handlers never see a key while this screen is up.
  const onKey = (event: KeyboardEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const action = event.type === 'keydown' ? actionOf(event) : null;

    if (action) {
      handle(action);
    }
  };

  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKey, true);
  paint();

  return {
    element,
    removeKeys: () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKey, true);
    },
  };
}

function makeButton(label: string, id: string): HTMLButtonElement {
  const button = document.createElement('button');

  button.textContent = label;
  button.dataset.action = id;
  button.tabIndex = -1;
  button.style.cssText =
    'border:0;border-radius:1.4vh;padding:1.6vh 3.2vw;font:inherit;font-weight:600;cursor:default';

  return button;
}
