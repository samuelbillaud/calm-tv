import type { AstroIntegration } from 'astro';

import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';

const REPOSITORY = 'https://github.com/samuelbillaud/calm-tv';
// GitHub Pages serves the repository at /calm-tv/: the site at its root, the demo under /calm-tv/demo/.
const BASE = '/calm-tv';

/**
 * In development, serve the demo's page at /demo/ as GitHub Pages does: Vite serves public/demo/index.html only
 * under its full name. Astro may strip the base before this runs.
 */
const demoIndex: AstroIntegration = {
  name: 'calm-tv-demo-index',
  hooks: {
    'astro:server:setup': ({ server }) => {
      server.middlewares.use((request, _response, next) => {
        if (request.url !== undefined && /^(?:\/calm-tv)?\/demo\/(?:\?|$)/u.test(request.url)) {
          request.url = request.url.replace('/demo/', '/demo/index.html');
        }
        next();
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
    demoIndex,
    starlight({
      title: 'Calm TV',
      description: 'A calm, ad-free home screen for Samsung TVs.',
      favicon: '/favicon.png',
      customCss: ['./src/styles/theme.css'],
      components: {
        LanguageSelect: './src/components/overrides/LanguageSelect.astro',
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
            { slug: 'docs/tv-setup' },
            { slug: 'docs/home-button' },
            { slug: 'docs/architecture' },
          ],
        },
      ],
    }),
  ],
});
