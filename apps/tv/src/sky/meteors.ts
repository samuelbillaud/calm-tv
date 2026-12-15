/**
 * Shooting stars: rare, random, only on a dark sky and only while the home screen is visible.
 */

export interface MeteorOptions {
  /** Called before each shooting star; return `false` to skip it. */
  canShow: () => boolean;
  /** Delay before the next attempt, in ms. */
  nextDelay: () => number;
}

export function startMeteors(
  layer: HTMLElement,
  { canShow, nextDelay }: MeteorOptions,
): () => void {
  let timer = 0;
  const spawn = () => {
    if (canShow()) {
      const meteor = document.createElement('div');
      const direction = Math.random() < 0.5 ? -1 : 1;
      const dx = direction * (420 + Math.random() * 320);
      const dy = 160 + Math.random() * 180;

      meteor.className = 'meteor';
      meteor.style.left = `${15 + Math.random() * 70}%`;
      meteor.style.top = `${4 + Math.random() * 26}%`;
      meteor.style.setProperty('--dx', `${dx}px`);
      meteor.style.setProperty('--dy', `${dy}px`);
      meteor.style.setProperty('--a', `${(Math.atan2(dy, dx) * 180) / Math.PI}deg`);
      meteor.addEventListener('animationend', () => meteor.remove());
      layer.appendChild(meteor);
    }
    timer = window.setTimeout(spawn, nextDelay());
  };

  timer = window.setTimeout(spawn, 3000);

  return () => window.clearTimeout(timer);
}
