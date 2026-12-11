/**
 * The boot screen — first visit per session, ≈1.5 s (components/Preloader.astro). Never under OS reduced motion.
 *   1 · the logo (its inline SVG, coloured by the night theme) and the words COFFEE WIZARD (the pixel font) are drawn
 *       once into small canvases and sampled into a grid of chunky blocks; every block flies in from a random spot
 *   2 · the bar fills with the REAL progress of: the fonts, the hero poster, the first frame of the first sequence,
 *       the hero's motion chunk — never faster than 1.5 s in all
 *   3 · «اسحب لتحت وابدأ» blinks, then the screen leaves through a Bayer pixel dissolve (motion/pixel.ts)
 * Any key, click, wheel or touch skips it. Dispatches `site:intro-done` as it starts to leave (config.ts introDone()).
 */
import { gsap } from 'gsap';
import type { Scene } from '../index';
import { lenis } from '../smooth-scroll';
import { Pixelator } from '../pixel';

const MIN_MS = 1500;
const HOLD_MS = 650;
type Block = { x: number; y: number; sx: number; sy: number; s: number; c: string; d: number };

const scene: Scene = async (root, env) => {
  const html = document.documentElement;
  const finish = () => window.dispatchEvent(new Event('site:intro-done'));
  if (env.reduce || html.classList.contains('intro-seen')) { root.remove(); finish(); return; }
  try { sessionStorage.setItem('site-intro', '1'); } catch { /* private mode */ }
  lenis?.stop();

  const canvas = root.querySelector<HTMLCanvasElement>('.boot__canvas')!;
  const fill = root.querySelector<HTMLElement>('.boot__fill')!;
  const ctx = canvas.getContext('2d')!;
  const styles = getComputedStyle(root);
  const bg = styles.backgroundColor;
  const ink = styles.color;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = innerWidth, H = innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);

  // ---------- progress: real work, at least MIN_MS ----------
  let done = 0, shown = 0, skip = false, leaving = false;
  const started = performance.now();
  const track = (p: Promise<unknown>) => p.catch(() => {}).finally(() => { done++; });
  const poster = root.dataset.poster, first = root.dataset.first;
  const tasks = [
    track(document.fonts.load('8px "Press Start 2P"').then(() => document.fonts.ready)),
    track(poster ? new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = poster; }) : Promise.resolve()),
    track(first ? fetch(first) : Promise.resolve()),
    track(import('./hero')),
  ];
  const total = tasks.length;

  // ---------- the blocks ----------
  await document.fonts.load('8px "Press Start 2P"').catch(() => {});
  const blocks: Block[] = [];
  const logoSize = Math.max(3, Math.floor(Math.min(W, H) * 0.36 / 44)) * dpr;
  const textSize = Math.max(2, Math.min(6, Math.floor(W * 0.84 / 106))) * dpr;
  const cx = canvas.width / 2, top = canvas.height * 0.2;

  const sample = (img: CanvasImageSource, w: number, h: number, size: number, ox: number, oy: number, color?: string) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img, 0, 0, w, h);
    const px = g.getImageData(0, 0, w, h).data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (px[i + 3] < 110) continue;
      blocks.push({
        x: ox + x * size, y: oy + y * size,
        sx: Math.random() * canvas.width, sy: Math.random() * canvas.height, s: size,
        c: color ?? `rgb(${px[i]},${px[i + 1]},${px[i + 2]})`,
        d: Math.random() * 0.45 + (y / h) * 0.25,
      });
    }
  };

  // the logo: its inline SVG with the CSS colours resolved (an <img> of an SVG cannot read CSS variables)
  const svg = root.querySelector<SVGSVGElement>('.boot__logo svg');
  if (svg) {
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.querySelectorAll<SVGElement>('[fill^="var("]').forEach((el) => {
      const name = el.getAttribute('fill')!.slice(4, -1);
      el.setAttribute('fill', styles.getPropertyValue(name).trim() || ink);
    });
    const vb = svg.viewBox.baseVal;
    copy.setAttribute('width', String(vb.width)); copy.setAttribute('height', String(vb.height));
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }));
    const img = new Image();
    await new Promise((r) => { img.onload = img.onerror = r; img.src = url; });
    URL.revokeObjectURL(url);
    const gw = 44, gh = Math.round(44 * vb.height / vb.width);
    if (img.naturalWidth) sample(img, gw, gh, logoSize, cx - (gw * logoSize) / 2, top);
  }
  // the name, in the pixel font: one block per font pixel (Press Start 2P is drawn on an 8 px grid)
  const name = root.querySelector('.boot__name')?.textContent ?? '';
  const tc = document.createElement('canvas');
  const tg = tc.getContext('2d')!;
  tg.font = '8px "Press Start 2P"';
  tc.width = Math.ceil(tg.measureText(name).width) + 2; tc.height = 10;
  tg.font = '8px "Press Start 2P"';
  tg.textBaseline = 'top';
  tg.fillStyle = '#fff';
  tg.fillText(name, 1, 1);
  const logoBottom = top + Math.round(44 * 1.03) * logoSize + 28 * dpr;
  sample(tc, tc.width, tc.height, textSize, cx - (tc.width * textSize) / 2, logoBottom, ink);

  const art = document.createElement('canvas');
  art.width = canvas.width; art.height = canvas.height;
  const actx = art.getContext('2d')!;
  const draw = (target: CanvasRenderingContext2D, k: number) => {
    target.fillStyle = bg;
    target.fillRect(0, 0, canvas.width, canvas.height);
    for (const b of blocks) {
      const t = Math.min(Math.max((k - b.d) / 0.5, 0), 1);
      const e = 1 - (1 - t) ** 3;
      target.globalAlpha = 0.25 + 0.75 * t;
      target.fillStyle = b.c;
      target.fillRect(Math.round(b.sx + (b.x - b.sx) * e), Math.round(b.sy + (b.y - b.sy) * e), b.s, b.s);
    }
    target.globalAlpha = 1;
  };

  // ---------- the loop ----------
  const px = new Pixelator(canvas);
  const assemble = { k: 0 };
  gsap.to(assemble, { k: 1.2, duration: 1.15, ease: 'none' });
  const tick = () => {
    if (leaving) return;
    shown += (done / total - shown) * 0.2;
    const elapsed = performance.now() - started;
    const p = Math.min(shown, elapsed / MIN_MS);
    fill.style.transform = `scaleX(${Math.round(p * 16) / 16})`;      // the bar fills in 16 chunks
    if (p > 0.5) root.classList.add('is-brewing');
    draw(ctx, assemble.k);
    if ((done === total && elapsed >= MIN_MS && shown > 0.98) || skip) ready();
  };
  gsap.ticker.add(tick);

  let readyAt = 0;
  const ready = () => {
    if (!readyAt) { readyAt = performance.now(); fill.style.transform = 'scaleX(1)'; root.classList.add('is-ready'); }
    if (skip || performance.now() - readyAt > HOLD_MS) leave(skip ? 0.3 : 0.6);
  };

  const leave = (duration: number) => {
    if (leaving) return;
    leaving = true;
    gsap.ticker.remove(tick);
    EVENTS.forEach((e) => window.removeEventListener(e, onSkip));
    draw(actx, 2);
    root.classList.add('is-leaving');
    finish();
    lenis?.start();
    const out = { t: 0 };
    gsap.to(out, {
      t: 1, duration, ease: 'none',
      onUpdate: () => px.draw(art, 'clear', out.t, 12 * dpr + 28 * dpr * out.t),
      onComplete: () => root.remove(),
    });
  };

  const EVENTS = ['keydown', 'pointerdown', 'wheel', 'touchstart'] as const;
  const onSkip = () => { skip = true; };
  EVENTS.forEach((e) => window.addEventListener(e, onSkip, { passive: true }));
};
export default scene;
