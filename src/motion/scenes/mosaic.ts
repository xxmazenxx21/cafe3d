/**
 * Space — every photo reveals mosaic → sharp as it enters (views/home/Space.astro): a 2D canvas over the <img> draws
 * the photo at 48 → 24 → 12 → 6 → 3 px blocks, then fades away (≈0.7 s). OS reduced motion / no JS: the sharp photos.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Scene } from '../index';
import { paint, Pixelator } from '../pixel';

const BLOCKS = [48, 24, 12, 6, 3];

const scene: Scene = (root, env) => {
  if (env.reduce) return;
  root.classList.add('is-live');
  root.querySelectorAll<HTMLElement>('.photo').forEach((fig) => {
    const img = fig.querySelector('img')!;
    const canvas = document.createElement('canvas');
    canvas.className = 'photo__mosaic';
    canvas.setAttribute('aria-hidden', 'true');
    fig.querySelector('.photo__frame')!.append(canvas);
    const px = new Pixelator(canvas);
    const run = async () => {
      if (!img.complete) await new Promise((r) => img.addEventListener('load', r, { once: true }));
      await img.decode().catch(() => {});
      const r = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * r); canvas.height = Math.round(canvas.clientHeight * r);
      // the photo scaled down once (the finest step is 3 px blocks): every step then reads this small canvas
      const src = document.createElement('canvas');
      src.width = Math.ceil(canvas.width / 2); src.height = Math.ceil(canvas.height / 2);
      paint(src.getContext('2d')!, img, src.width, src.height);
      const tl = gsap.timeline({ onComplete: () => canvas.remove() });
      BLOCKS.forEach((b, i) => tl.call(() => px.draw(src, null, 0, b * r), undefined, i * 0.11));
      tl.to(canvas, { opacity: 0, duration: 0.25, ease: 'steps(3)' }, BLOCKS.length * 0.11);
    };
    px.draw({ flat: getComputedStyle(fig).backgroundColor }, null, 0, 1);
    ScrollTrigger.create({ trigger: fig, start: 'top 82%', once: true, onEnter: () => { run(); } });
  });
};
export default scene;
