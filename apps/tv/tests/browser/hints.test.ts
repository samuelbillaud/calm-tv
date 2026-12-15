import { describe, expect, it } from 'vitest';

import { setLanguage } from '../../src/i18n.ts';
import { backHint, HINTS, renderHints } from '../../src/ui/hints.ts';

describe('key hints', () => {
  it('draws the arrows as icons and the other keys as text, each before its label', () => {
    setLanguage('fr');
    const bar = document.createElement('div');

    renderHints(bar, HINTS.editHome);
    const hints = [...bar.children];

    expect(hints).toHaveLength(4);
    expect(hints[0]?.querySelector('b')?.textContent).toBe('OK');
    expect(hints[0]?.textContent).toBe('OKsaisir / déposer');
    expect(hints[1]?.querySelectorAll('b svg')).toHaveLength(2);
    expect(hints[1]?.textContent).toBe('déplacer');
    expect(hints[3]?.textContent).toBe('Retourterminer');
  });

  it('keeps the translations plain text: an element goes where its placeholder is', () => {
    setLanguage('en');
    const hint = document.createElement('p');

    hint.append(backHint());
    expect(hint.innerHTML).toBe('Press <kbd>Esc</kbd> to go back home');
  });
});
