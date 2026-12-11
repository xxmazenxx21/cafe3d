/**
 * Final CTA — «تكمل؟» over the steaming cup (views/home/Final.astro). One sequence on a sticky 2D canvas: it dissolves in
 * from the flat colour of the section before (mosaic down + Bayer swap, motion/pixel.ts), then the steam rises with the
 * scroll. OS reduced motion: the key still, no canvas.
 */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { gsap } from 'gsap';
import type { Scene } from '../index';
import { Sequence } from '../film';
import { dissolve, Pixelator, type Source } from '../pixel';
import { whenNear } from '../near';

const scene: Scene = (root, env) => {
  if (env.reduce) return;
  root.classList.add('is-scrub');
  const canvas = root.querySelector<HTMLCanvasElement>('.final__canvas')!;
  const view = root.querySelector<HTMLElement>('.final__view')!;
  const seq = new Sequence(root.dataset.seq!);
  const px = new Pixelator(canvas);
  const flat: Source = { flat: getComputedStyle(root).getPropertyValue('--final-from').trim() || '#482210' };
  let dirty = true, p = 0, last = '';
  seq.onFrame = () => { dirty = true; };
  whenNear(root, () => seq.load(), '100%');

  new ResizeObserver(() => {
    const r = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(view.clientWidth * r); canvas.height = Math.round(view.clientHeight * r);
    dirty = true;
  }).observe(view);

  // from the section entering (top bottom) to the end of the hold: the dissolve happens while it slides in
  ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom bottom', onUpdate: (self) => { p = self.progress; } });
  let near = false;
  ScrollTrigger.create({ trigger: root, start: 'top 200%', end: 'bottom -100%', onToggle: (self) => { near = self.isActive; if (!near) seq.release(); } });

  gsap.ticker.add(() => {
    if (!near || !seq.n) return;
    const f = Math.min(Math.max((p - 0.2) / 0.8, 0), 1);
    const idx = seq.index(f);
    seq.want(idx);
    const shot = seq.get(idx) ?? flat;
    const d = dissolve(p - 0.22, 0.2, 28);
    const a: Source = p < 0.22 + 0.2 ? flat : shot;
    const b: Source = p < 0.22 + 0.2 ? shot : null;
    const key = `${idx}|${Math.round(d.t * 16)}|${Math.round(d.block)}|${shot === flat}`;
    if (key === last && !dirty) return;
    last = key; dirty = false;
    px.draw(a, b, d.t, d.active ? d.block : 1);
  });
};
export default scene;
