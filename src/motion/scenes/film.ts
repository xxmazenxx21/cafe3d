/**
 * The film — four drink chapters on ONE sticky 2D canvas (views/home/Film.astro, docs/bean-to-cup-treatment.md §2–5).
 * g = 0…N along the wrapper (one unit per chapter). Inside a chapter the frame follows the scroll; every boundary is a
 * pixel dissolve (mosaic up → Bayer swap → mosaic down, motion/pixel.ts): in from 'clear' over the hero bean, between
 * the clips, and out to the flat night colour the desserts start on. Pure function of the scroll: it reverses.
 * Captions: sticky in their own chapter, faded by opacity (they stay in the accessibility tree).
 * The film is 2D: the css tier plays it exactly like the full tier. OS reduced motion: plain flow, one key still per
 * chapter (no canvas, no dissolves). Sequences load when their chapter is about one viewport away.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Scene } from '../index';
import { Sequence } from '../film';
import { dissolve, Pixelator, type Source } from '../pixel';
import { whenNear } from '../near';
import { unlock } from '../achievements';

const SPAN = 0.1;          // half-length of a dissolve, in chapters
const EDGE = 0.1;          // where the first dissolve (from the hero) and the last one (to the night colour) are centred

const scene: Scene = (root, env) => {
  const chapters = gsap.utils.toArray<HTMLElement>('[data-seq]', root);
  if (env.reduce) {
    // composed frames: the key still of every chapter in flow, faded in once as it enters
    chapters.forEach((c) => whenNear(c, () => c.classList.add('is-in'), '-10%'));
    return;
  }
  root.classList.add('is-scrub');
  const N = chapters.length;
  const canvas = root.querySelector<HTMLCanvasElement>('.film__canvas')!;
  const stage = root.querySelector<HTMLElement>('[data-stage]');
  const view = root.querySelector<HTMLElement>('.film__view')!;
  const px = new Pixelator(canvas);
  const flat: Source = { flat: getComputedStyle(root).getPropertyValue('--film-flat').trim() || '#1A0D07' };
  const seqs = chapters.map((c) => new Sequence(c.dataset.seq!));
  const focus = chapters.map((c) => Number(c.dataset.focus ?? 0.5));
  const copies = chapters.map((c) => c.querySelector<HTMLElement>('.chapter__copy')!);
  let dirty = true;
  seqs.forEach((s, i) => {
    s.onFrame = () => { dirty = true; };
    whenNear(chapters[i], () => s.load(), '100%');
  });

  const fit = () => {
    const r = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(view.clientWidth * r); canvas.height = Math.round(view.clientHeight * r);
    dirty = true;
  };
  new ResizeObserver(fit).observe(view);

  let g = 0;
  ScrollTrigger.create({ trigger: root, start: 'top top', end: 'bottom bottom', onUpdate: (self) => { g = self.progress * N; } });

  /** chapter i at local position q (0…1): its frame (the window around it stays decoded) */
  const frame = (i: number, q: number): Source => {
    const s = seqs[i];
    if (!s.n) return flat;
    const idx = s.index((q - 0.04) / 0.92);
    return s.get(idx) ?? flat;
  };

  let last = '';
  const ids = new WeakMap<object, number>();
  let nextId = 1;
  const idOf = (s: Source) => (s && typeof s === 'object' ? (ids.get(s) ?? (ids.set(s, nextId++), nextId - 1)) : String(s));
  let active = -1, achieved = 0;

  gsap.ticker.add(() => {
    const i = Math.min(Math.max(Math.floor(g), 0), N - 1);
    const q = g - i;
    // which frames each sequence must keep decoded: the current one, and the ends of its neighbours near a boundary
    seqs.forEach((s, j) => {
      if (!s.n) return;
      if (j === i) s.want(s.index((q - 0.04) / 0.92), q > 0.7 ? [s.n - 1] : []);
      else if (j === i + 1 && q > 0.6) s.want(0);
      else if (j === i - 1 && q < 0.4) s.want(s.n - 1);
      else if (Math.abs(j - i) > 1) s.release();
    });

    let a: Source, b: Source = null, t = 0, block = 1;
    if (g < EDGE + SPAN) {                                    // in from the hero
      const d = dissolve(g - EDGE, SPAN);
      a = 'clear'; b = frame(0, q); t = d.t; block = d.block;
      if (g <= EDGE - SPAN) { a = 'clear'; b = null; block = 1; }
    } else if (g > N - EDGE - SPAN) {                         // out to the night colour
      const d = dissolve(g - (N - EDGE), SPAN);
      a = frame(N - 1, g - (N - 1)); b = flat; t = d.t; block = d.block;
    } else {
      const k = Math.round(g);
      if (k >= 1 && k <= N - 1 && Math.abs(g - k) < SPAN) {   // between two clips
        const d = dissolve(g - k, SPAN);
        a = frame(k - 1, 1 + (g - k)); b = frame(k, Math.max(g - k, 0)); t = d.t; block = d.block;
      } else a = frame(i, q);
    }
    px.focus = [seqs[i].set === 'm' ? 0.5 : focus[i], 0.5];          // the phone set is already cropped around it

    const key = `${idOf(a)}|${idOf(b)}|${Math.round(t * 16)}|${Math.round(block)}`;
    if (key !== last || dirty) { last = key; dirty = false; px.draw(a, b, t, block); }

    // captions: in at q 0.15–0.25, out at 0.5–0.58 (the last chapter holds a little longer)
    copies.forEach((c, j) => {
      const lq = g - j;
      const out = j === N - 1 ? 0.62 : 0.5;
      const o = Math.min(Math.max((lq - 0.15) / 0.1, 0), 1) * (1 - Math.min(Math.max((lq - out) / 0.08, 0), 1));
      const v = Math.round(o * 100) / 100;
      if (c.dataset.o !== String(v)) { c.dataset.o = String(v); c.style.opacity = String(v); c.classList.toggle('is-active', v > 0.5); }
    });
    if (i !== active) { active = i; if (stage) stage.textContent = String(i + 1); }
    const on = g > EDGE && g < N - EDGE;                      // the HUD only while a clip is on screen
    if (on !== view.classList.contains('is-on')) view.classList.toggle('is-on', on);
    if (g > 1.3 && achieved < 1) { achieved = 1; unlock('espresso', env.reduce); }
    if (g > 2.45 && achieved < 2) { achieved = 2; unlock('milk', env.reduce); }
  });

  // a focused link inside a faded caption: scroll its chapter so the caption is shown
  copies.forEach((c, j) => c.addEventListener('focusin', () => {
    if (c.classList.contains('is-active')) return;
    const st = ScrollTrigger.getAll().find((s) => s.trigger === root);
    if (st) window.scrollTo({ top: st.start + ((j + 0.35) / N) * (st.end - st.start) });
  }));
};
export default scene;
