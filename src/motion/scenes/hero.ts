/**
 * Hero — pixel → real (views/home/Hero.astro · act bean-to-cup, host hero). The section is tall, its view sticky;
 * scroll progress p goes to the bridge (`hero.p`): the act steps 1/8 → 1/4 → 1/2 → 1 and fades every old-console
 * effect out, then the bean falls into the film (scenes/film.ts dissolves in over it). The HUD names the render scale.
 * css tier (no WebGL): the photoreal still is pixelated on a 2D canvas with the same steps (motion/pixel.ts).
 * OS reduced motion: the stage draws the photoreal bean, still; the copy stays.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Scene } from '../index';
import { addAct } from '../stage';
import { hero, poster } from '../stage/bridge';
import { heroLevel, retroLevel, STEPS } from '../levels';
import { Pixelator } from '../pixel';

const scene: Scene = (root, env) => {
  const host = root.querySelector<HTMLElement>('.stage-host')!;
  const hud = root.querySelector<HTMLElement>('[data-gfx]');
  const copy = root.querySelector<HTMLElement>('.hero__copy')!;
  hero.dir = env.dir;
  hero.still = env.reduce;

  // dev only: a still of the act for the css tier / no-JS posters (scripts/shoot-stills.mjs)
  const shot = import.meta.env.DEV ? new URLSearchParams(location.search).get('poster') : null;
  if (shot === 'hero-pixel' || shot === 'hero-real') {
    poster.on = true;
    hero.p = shot === 'hero-pixel' ? 0 : 0.7;
    document.documentElement.classList.add('poster');
  }

  addAct(env, async () => (await import('../stage/acts/bean-to-cup')).createBeanToCupAct(host, 'hero'));

  const label = (p: number) => {
    const { step } = retroLevel(heroLevel(p));
    if (hud) hud.textContent = step >= 3 ? hud.dataset.hd! : `1/${1 / STEPS[step]}`;
    return step;
  };

  // css tier: the photoreal still, pixelated by the same steps the WebGL act takes
  const fallback = root.querySelector<HTMLCanvasElement>('.hero__fallback');
  let pix: Pixelator | null = null, still: HTMLImageElement | null = null, lastStep = -1, tall = false;
  const css = () => document.documentElement.dataset.tier === 'css';
  const paintFallback = (step: number) => {
    if (!fallback || !css()) return;
    if (!still) {
      still = new Image();
      still.decoding = 'async';
      tall = fallback.clientWidth / fallback.clientHeight < 0.9;   // the same switch the act makes
      still.src = tall ? fallback.dataset.srcM! : fallback.dataset.src!;
      still.onload = () => { lastStep = -1; paintFallback(label(hero.p)); };
      pix = new Pixelator(fallback);
      const fit = () => {
        const r = Math.min(window.devicePixelRatio || 1, 2);
        fallback.width = Math.round(fallback.clientWidth * r); fallback.height = Math.round(fallback.clientHeight * r);
        lastStep = -1; paintFallback(label(hero.p));
      };
      new ResizeObserver(fit).observe(fallback);
      root.classList.add('has-fallback');
      return;
    }
    if (!still.complete || !pix || step === lastStep || !fallback.width) return;
    lastStep = step;
    pix.focus = [tall ? 0.5 : 0.75, 0.5];   // the bean (the canvas is mirrored in RTL, like the world)
    pix.draw(still, null, 0, (1 / STEPS[step]) * Math.min(window.devicePixelRatio || 1, 2));
  };

  if (env.reduce || poster.on) {
    label(env.reduce ? 1 : hero.p);
    paintFallback(3);
    new MutationObserver(() => paintFallback(3)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tier'] });
    return;
  }

  root.classList.add('is-scrub');
  ScrollTrigger.create({
    trigger: root, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => { hero.p = self.progress; paintFallback(label(self.progress)); },
  });
  paintFallback(label(0));
  new MutationObserver(() => paintFallback(label(hero.p))).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tier'] });

  // the copy reads first, then makes room for the upgrade (opacity only: it stays in the accessibility tree)
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.4 } })
    .fromTo(copy, { opacity: 1, y: 0 }, { opacity: 0, y: -60, duration: 0.1 }, 0.3)
    .set({}, {}, 1);
  // keyboard focus on a button that has faded: bring the copy back
  copy.addEventListener('focusin', () => { if (hero.p > 0.3) window.scrollTo({ top: 0 }); });

  if (env.desktop) {
    const move = gsap.quickTo(hero, 'mx', { duration: 0.8, ease: 'power3.out' });
    const tilt = gsap.quickTo(hero, 'my', { duration: 0.8, ease: 'power3.out' });
    window.addEventListener('pointermove', (e) => { move((e.clientX / innerWidth) * 2 - 1); tilt(-((e.clientY / innerHeight) * 2 - 1)); }, { passive: true });
  }
};
export default scene;
