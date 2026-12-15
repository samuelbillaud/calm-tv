import type { Plugin } from 'vite';

import { playwright } from '@vitest/browser-playwright';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

import { iconsByAppId } from './src/lib/apps.ts';

const { version } = JSON.parse(readFileSync(new URL('package.json', import.meta.url), 'utf8')) as {
  version: string;
};

/** Your own app icons (`public/app-icons/`, not committed): copied with `public/`, listed here. */
const iconsFolder = new URL('public/app-icons/', import.meta.url);
const appIcons = iconsByAppId(existsSync(iconsFolder) ? readdirSync(iconsFolder) : []);

/**
 * The TV loads the app from its local package (file-like origin), where ES module scripts can be
 * blocked. The build is therefore a single classic script: IIFE output, and no `type="module"`.
 */
function classicScript(): Plugin {
  return {
    name: 'calm-tv:classic-script',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: (html) =>
      html.replace(/<script type="module" crossorigin src=/g, '<script defer src='),
  };
}

/**
 * Real Chromium driven by Playwright, at the TV resolution. A new object for each project: Vitest
 * names the browser instances after their project, so a shared one would be renamed.
 */
const browser = () => ({
  enabled: true,
  headless: true,
  // Reduced motion: a test never waits for an animation to end, whatever the load of the machine.
  provider: playwright({ contextOptions: { reducedMotion: 'reduce' } }),
  instances: [{ browser: 'chromium' as const }],
  viewport: { width: 1920, height: 1080 },
  screenshotFailures: false,
});

export default defineConfig({
  // Relative URLs: the same build works from the TV package and from a GitHub Pages sub-path.
  base: './',
  define: { __APP_VERSION__: JSON.stringify(version), __APP_ICONS__: JSON.stringify(appIcons) },
  plugins: [classicScript()],
  build: {
    target: 'chrome94', // web engine of Tizen 7 (2023 TVs)
    cssTarget: 'chrome94',
    modulePreload: false,
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: { format: 'iife' },
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['tests/unit/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['tests/browser/**/*.test.ts'],
          browser: browser(),
        },
      },
      {
        extends: true,
        test: {
          name: 'visual',
          include: ['tests/visual/**/*.test.ts'],
          browser: browser(),
        },
      },
    ],
  },
});
