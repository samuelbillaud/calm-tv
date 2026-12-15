/**
 * Turns a Markdown file of the repository's docs/ folder into a Starlight page (pure: no file access).
 *
 * docs/ stays the only source, readable as is on GitHub. For the site:
 *   - the first "# Title" becomes the page title (Starlight shows it itself);
 *   - a list of links to the page's own headings goes: Starlight lists them beside the page;
 *   - links to another doc become links to its page;
 *   - links to files of the repository (code, configs) point to them on GitHub;
 *   - the "Edit page" link opens the file of docs/, not the generated copy.
 */

import { posix } from 'node:path';

export const REPOSITORY = 'https://github.com/samuelbillaud/calm-tv';
export const BRANCH = 'main';
const IMAGES = 'docs/images/';

export interface DocPage {
  /** Page slug, e.g. "tv-setup" for docs/tv-setup.md. */
  slug: string;
  /** The page, with its frontmatter. */
  content: string;
}

/** `file` is the path inside docs/, e.g. "tv-setup.md". */
export function toPage(file: string, markdown: string): DocPage {
  const slug = file.replace(/\.md$/, '');
  const heading = /^# +(.+?)\s*$/m.exec(markdown);

  if (!heading?.[1]) {
    throw new Error(`docs/${file}: a page needs a "# Title" line.`);
  }
  const title = heading[1];
  const body = markdown.replace(heading[0], '').replace(/^\s*\n/, '');
  const frontmatter = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `editUrl: ${JSON.stringify(`${REPOSITORY}/edit/${BRANCH}/docs/${file}`)}`,
    '---',
    '',
  ].join('\n');

  return { slug, content: frontmatter + rewriteLinks(withoutContents(body), file) };
}

/** Removes the lists whose items are all links to headings of the page ("- [Title](#anchor)"). */
export function withoutContents(markdown: string): string {
  return markdown.replace(/(^|\n\n)(?:- \[[^\]]+\]\(#[^)\s]+\)\n)+(?!- )\n?/g, '$1');
}

/** Rewrites the relative targets of Markdown links and images; absolute URLs and anchors stay. */
export function rewriteLinks(markdown: string, file: string): string {
  return markdown.replace(
    /(!?\[[^\]]*\]\()([^)\s]+)(\))/g,
    (_match, open: string, target: string, close: string) =>
      `${open}${rewriteTarget(target, file)}${close}`,
  );
}

function rewriteTarget(target: string, file: string): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#') || target.startsWith('/')) {
    return target;
  }
  const [path = '', anchor] = target.split('#');
  const hash = anchor === undefined ? '' : `#${anchor}`;
  // Resolved from the repository root: docs/ files sit in "docs/".
  const resolved = posix.normalize(posix.join('docs', posix.dirname(file), path));

  if (resolved.startsWith('docs/') && resolved.endsWith('.md')) {
    // Pages are at /docs/<slug>/: a sibling page is one level up.
    return `../${resolved.slice('docs/'.length, -'.md'.length)}/${hash}`;
  }
  if (resolved.startsWith(IMAGES)) {
    // The images are copied to src/assets/docs/, three levels above src/content/docs/docs/<slug>.md.
    return `../../../assets/docs/${resolved.slice(IMAGES.length)}`;
  }

  return `${REPOSITORY}/blob/${BRANCH}/${resolved}${hash}`;
}
