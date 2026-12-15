import type { AstroIntegration } from 'astro';

import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { REPOSITORY } from './src/site.ts';

// GitHub Pages serves the repository at /calm-tv/: the site at its root, the demo under /calm-tv/demo/.
const BASE = '/calm-tv';

/**
 * Development only. Serve the demo's page at /demo/ as GitHub Pages does: Vite serves public/demo/index.html only
 * under its full name. Astro may strip the base before this runs.
 */
const development: AstroIntegration = {
  name: 'calm-tv-development',
  hooks: {
    'astro:server:setup': ({ server }) => {
      server.middlewares.use((request, _response, next) => {
        if (request.url !== undefined && /^(?:\/calm-tv)?\/demo\/(?:\?|$)/u.test(request.url)) {
          request.url = request.url.replace('/demo/', '/demo/index.html');
        }
        next();
      });

      // The guides and their images are copied from the repository's docs/ at start-up: copy them again when
      // docs/ changes, or the site keeps showing the old ones.
      const docs = fileURLToPath(new URL('../../docs', import.meta.url));
      let timer: ReturnType<typeof setTimeout> | undefined;

      server.watcher.add(docs);
      server.watcher.on('all', (_event, path) => {
        if (!path.startsWith(docs)) {
          return;
        }
        clearTimeout(timer);
        timer = setTimeout(() => {
          execFile(process.execPath, ['scripts/sync-docs.ts'], (error) => {
            if (error !== null) {
              console.error(error.message);
            }
          });
        }, 200);
      });
    },
  },
};

export default defineConfig({
  site: 'https://samuelbillaud.github.io',
  base: BASE,
  // Starlight puts the sidebar's links under the page's language: the French "demo" goes to the only demo.
  // Astro does not add the base to a redirect's destination.
  redirects: { '/fr/demo': `${BASE}/demo/` },
  integrations: [
    development,
    starlight({
      title: 'Calm TV',
      description: 'A calm, ad-free home screen for Samsung TVs.',
      favicon: '/favicon.png',
      logo: { src: './src/assets/docs/logo.svg' },
      // Code blocks: the whole frame (title bar included) is rounded, like the rest (--calm-radius-md).
      expressiveCode: { styleOverrides: { borderRadius: '18px' } },
      customCss: ['./src/styles/theme.css'],
      components: {
        FallbackContentNotice: './src/components/overrides/FallbackContentNotice.astro',
        LanguageSelect: './src/components/overrides/LanguageSelect.astro',
        SocialIcons: './src/components/overrides/SocialIcons.astro',
        ThemeSelect: './src/components/overrides/ThemeSelect.astro',
      },
      // The home page is in English and French; the guides, in English for now (shown as such in French).
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
        fr: { label: 'Français', lang: 'fr' },
      },
      social: [{ icon: 'github', label: 'GitHub', href: REPOSITORY }],
      // The guides set their own link to docs/ (see scripts/docs.ts).
      editLink: { baseUrl: `${REPOSITORY}/edit/main/apps/site/` },
      sidebar: [
        {
          label: 'Try the demo',
          translations: { fr: 'Essayer la démo' },
          link: '/demo/',
        },
        {
          label: 'Guides',
          items: [
            // Short labels: a guide's full title would wrap in the sidebar.
            {
              slug: 'docs/tv-setup',
              label: 'Install on a TV',
              translations: { fr: 'Installer sur la TV' },
            },
            {
              slug: 'docs/home-button',
              label: 'The Home button',
              translations: { fr: 'Le bouton Home' },
            },
            {
              slug: 'docs/architecture',
              label: 'Architecture',
              translations: { fr: 'Architecture' },
            },
          ],
        },
      ],
    }),
  ],
});
