import { startApp } from './app.ts';
import { installDevKeys } from './dev.ts';
import { detectPlatform } from './platform/index.ts';

import './styles/base.css';
import './styles/sky.css';
import './styles/home.css';
import './styles/overlays.css';
import './styles/motion.css';

const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// No top-level await: the TV build is a classic script (see vite.config.ts).
void detectPlatform().then(async (platform) => {
  const app = await startApp({ platform, version: __APP_VERSION__, motion });

  if (!platform.isTV) {
    installDevKeys(app);
  }
});
