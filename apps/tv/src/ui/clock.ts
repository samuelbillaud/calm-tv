/**
 * The big clock (each changing digit rolls into place), the date, and the small clock of the top bar.
 */

import { locale } from '../i18n.ts';
import { forceReflow } from './geometry.ts';

export interface Clock {
  update(date: Date): void;
}

export function createClock(time: HTMLElement, dateLine: HTMLElement, small: HTMLElement): Clock {
  let shown = '';

  return {
    update(date) {
      const text = date.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });

      if (text !== shown) {
        const digits = [...text];

        if (time.childElementCount !== digits.length) {
          time.replaceChildren(
            ...digits.map(() => Object.assign(document.createElement('span'), { className: 'd' })),
          );
        }
        digits.forEach((char, i) => {
          const span = time.children[i] as HTMLElement;

          if (span.dataset.char === char) {
            return;
          }
          span.dataset.char = char;
          if (char === ':') {
            // Drawn as two dots, centred on the digits (see .sep in home.css).
            span.className = 'sep';
            span.replaceChildren(document.createElement('i'), document.createElement('i'));

            return;
          }
          span.className = /\d/.test(char) ? 'd digit' : 'd';
          span.textContent = char;
          if (shown) {
            // Restart the roll animation on this digit only.
            span.classList.remove('roll');
            forceReflow(span);
            span.classList.add('roll');
          }
        });
        small.textContent = text;
        shown = text;
      }
      const day = date.toLocaleDateString(locale(), {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      });
      const capitalised = day.charAt(0).toUpperCase() + day.slice(1);

      if (dateLine.textContent !== capitalised) {
        dateLine.textContent = capitalised;
      }
    },
  };
}
