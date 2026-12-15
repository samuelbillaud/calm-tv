import { describe, expect, it } from 'vitest';

import { REPOSITORY, rewriteLinks, toPage, withoutContents } from '../scripts/docs.ts';

/** Links as written in docs/tv-setup.md. */
const rewrite = (markdown: string) => rewriteLinks(markdown, 'tv-setup.md');

describe('toPage', () => {
  it('turns the first heading into the title and links "Edit page" to docs/', () => {
    const { slug, content } = toPage('tv-setup.md', '# Installing "Calm TV"\n\nThis guide…\n');

    expect(slug).toBe('tv-setup');
    expect(content).toBe(
      [
        '---',
        'title: "Installing \\"Calm TV\\""',
        `editUrl: "${REPOSITORY}/edit/main/docs/tv-setup.md"`,
        '---',
        'This guide…',
        '',
      ].join('\n'),
    );
  });

  it('refuses a page without a title', () => {
    expect(() => toPage('notes.md', 'No heading here.')).toThrow(/docs\/notes\.md/);
  });
});

describe('rewriteLinks', () => {
  it('links another doc to its page, keeping the anchor', () => {
    expect(rewrite('See [the plan](home-button.md#plan).')).toBe(
      'See [the plan](../home-button/#plan).',
    );
  });

  it('points files of the repository to GitHub', () => {
    expect(rewrite('[config](../apps/tv/src/config.ts)')).toBe(
      `[config](${REPOSITORY}/blob/main/apps/tv/src/config.ts)`,
    );
  });

  it('shows the images copied to the site', () => {
    expect(rewrite('![Settings](images/settings.jpg)')).toBe(
      '![Settings](../../../assets/docs/settings.jpg)',
    );
  });

  it('leaves anchors, absolute paths and URLs alone', () => {
    const markdown =
      '[a](#troubleshooting) [b](/demo/) [c](https://example.com/x.md) [d](mailto:x@y.z)';

    expect(rewrite(markdown)).toBe(markdown);
  });
});

describe('withoutContents', () => {
  it('removes a list of links to the headings of the page', () => {
    const markdown =
      'Intro.\n\n- [1. Install](#1-install)\n- [Troubleshooting](#troubleshooting)\n\n## 1. Install\n';

    expect(withoutContents(markdown)).toBe('Intro.\n\n## 1. Install\n');
  });

  it('keeps a list that also holds other items', () => {
    const markdown =
      'Intro.\n\n- [Install](#install)\n- [Tizen](https://tizen.org)\n\n## Install\n';

    expect(withoutContents(markdown)).toBe(markdown);
  });
});
