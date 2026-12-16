import { defineConfig } from 'vite';

/**
 * The Home watcher (docs/home-button.md), built alone into `dist-service/home-watcher.js` for
 * `pnpm tv:package --home-watcher`: a CommonJS module, as Tizen's web service runtime loads it
 * (`module.exports.onStart`). `WATCHER_TRIAL=1` builds the trial, which never launches anything.
 */
export default defineConfig({
  define: { __WATCHER_TRIAL__: JSON.stringify(process.env.WATCHER_TRIAL === '1') },
  build: {
    target: 'es2019',
    outDir: 'dist-service',
    emptyOutDir: true,
    minify: false,
    lib: {
      entry: 'src/platform/service/home-watcher.ts',
      formats: ['cjs'],
      fileName: () => 'home-watcher.js',
    },
  },
});
