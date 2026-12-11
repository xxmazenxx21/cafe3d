/**
 * Desserts — "character select" (views/home/Desserts.astro · act bean-to-cup, host desserts).
 * Two select buttons write `desserts.selected`; the act steps the outgoing dessert down to 1/8 and the incoming one up
 * to photoreal (time-driven, ≈1.1 s). Hovering / focusing a cheesecake flavour link tints the sauce (`flavour`).
 * Scroll-in (`enter`): the act dissolves out of the flat night colour the film ended on.
 * css tier: photoreal stills; the waiting dessert's still is pixelated (2D) — a switch steps both like the act does.
 * OS reduced motion: the switch cuts (the act cross-fades), no dissolve on enter. Without JS: both cards, both stills.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Scene } from '../index';
import { addAct } from '../stage';
import { desserts, poster } from '../stage/bridge';
import { retroLevel, STEPS, smooth } from '../levels';
import { Pixelator } from '../pixel';
import { unlock } from '../achievements';

const scene: Scene = (root, env) => {
  const host = root.querySelector<HTMLElement>('.stage-host')!;
  const buttons = gsap.utils.toArray<HTMLButtonElement>('[data-pick]', root);
  const cards = gsap.utils.toArray<HTMLElement>('[data-card]', root);
  desserts.dir = env.dir;
  desserts.still = env.reduce;
  root.classList.add('is-live');

  const shot = import.meta.env.DEV ? new URLSearchParams(location.search).get('poster') : null;
  if (shot === 'cheesecake' || shot === 'tiramisu') {
    poster.on = true;
    desserts.selected = shot === 'cheesecake' ? 0 : 1;
    desserts.enter = 1;
    document.documentElement.classList.add('poster');
  }

  ScrollTrigger.create({
    trigger: root, start: 'top 500%', once: true,          // built in idle chunks while the film plays
    onEnter: () => addAct(env, async () => (await import('../stage/acts/bean-to-cup')).createBeanToCupAct(host, 'desserts')),
  });
  if (env.reduce || poster.on) desserts.enter = 1;
  else ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'top top', onUpdate: (s) => { desserts.enter = s.progress; } });

  // ---------- css tier: stills, the waiting one pixelated ----------
  const stills = gsap.utils.toArray<HTMLElement>('[data-still]', root);
  const pix = stills.map((s) => {
    const c = s.querySelector('canvas');
    return c ? new Pixelator(c) : null;
  });
  const level = [1, 0];
  const paint = () => {
    if (document.documentElement.dataset.tier !== 'css') return;
    stills.forEach((s, i) => {
      const img = s.querySelector('img'), c = s.querySelector('canvas'), p = pix[i];
      if (!img || !c || !p || !img.complete || !img.naturalWidth) return;
      const r = Math.min(window.devicePixelRatio || 1, 2);
      if (c.width !== Math.round(c.clientWidth * r)) { c.width = Math.round(c.clientWidth * r); c.height = Math.round(c.clientHeight * r); }
      p.draw(img, null, 0, (1 / STEPS[retroLevel(level[i]).step]) * r);
    });
  };
  stills.forEach((s) => s.querySelector('img')?.addEventListener('load', paint));
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tier'] });

  const select = (i: number, user = true) => {
    if (desserts.selected === i && user) return;
    desserts.selected = i;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.pick) === i)));
    cards.forEach((c) => c.classList.toggle('is-selected', Number(c.dataset.card) === i));
    root.dataset.selected = String(i);
    if (user) unlock('dessert', env.reduce);
    // css tier: the same steps as the act, on the stills
    const anim = { t: 0 };
    if (env.reduce) { level[i] = 1; level[1 - i] = 0; paint(); return; }
    gsap.to(anim, {
      t: 1, duration: 1.1, ease: 'none',
      onUpdate: () => { level[i] = smooth(0.45, 1, anim.t); level[1 - i] = 1 - smooth(0, 0.55, anim.t); paint(); },
    });
  };
  buttons.forEach((b) => b.addEventListener('click', () => select(Number(b.dataset.pick))));
  select(desserts.selected, false);

  root.querySelectorAll<HTMLElement>('[data-flavour]').forEach((a) => {
    const f = () => { desserts.flavour = Number(a.dataset.flavour); };
    a.addEventListener('pointerenter', f);
    a.addEventListener('focus', f);
  });

  if (env.desktop) {
    const move = gsap.quickTo(desserts, 'mx', { duration: 0.8, ease: 'power3.out' });
    const tilt = gsap.quickTo(desserts, 'my', { duration: 0.8, ease: 'power3.out' });
    root.addEventListener('pointermove', (e) => { move((e.clientX / innerWidth) * 2 - 1); tilt(-((e.clientY / innerHeight) * 2 - 1)); }, { passive: true });
  }
};
export default scene;
