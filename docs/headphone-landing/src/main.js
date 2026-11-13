import { initHeroScene } from './scene-setup.js';

const heroEl = document.getElementById('hero-render');
if (heroEl && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  initHeroScene(heroEl, 'black');
}

