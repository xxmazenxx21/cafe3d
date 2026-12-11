/**
 * Image sequences for the film player (scenes/film.ts, scenes/finale.ts). Never a scrubbed <video>.
 *   /media/seq/<name>/manifest.json   { d: {w, h, n}, m: {w, h, n} }   (scripts/make-sequence.mjs, `npm run seq`)
 *   /media/seq/<name>/d/0001.webp …   desktop · /m/ phones (portrait crop, half the frames)
 * Frames are fetched as Blobs (4 at a time) once `load()` is called (the chapter is about a viewport away). Only a
 * window around the wanted frame is decoded as ImageBitmaps (off the main thread); every other bitmap is closed —
 * flat memory on iOS Safari. The window is ±24 desktop frames = ±12 phone frames: the same span of the clip.
 */
import { BP } from './config';

type Manifest = Record<'d' | 'm', { w: number; h: number; n: number }>;
const PARALLEL = 4;

export class Sequence {
  readonly set: 'd' | 'm' = matchMedia(BP.mobile).matches ? 'm' : 'd';
  n = 0;
  private blobs: (Blob | undefined)[] = [];
  private bitmaps = new Map<number, ImageBitmap>();
  private pending = new Set<number>();
  private keep = new Set<number>();
  private started = false;
  private next = 0;
  private center = 0;
  private extra: number[] = [];
  private trash: ImageBitmap[] = [];
  private sweeping = false;
  readonly window = this.set === 'm' ? 12 : 24;
  onFrame: (() => void) | null = null;   // a frame in the window got decoded: repaint

  constructor(readonly name: string) {}

  url(i: number) { return `/media/seq/${this.name}/${this.set}/${String(i + 1).padStart(4, '0')}.webp`; }

  async load() {
    if (this.started) return;
    this.started = true;
    const m: Manifest = await (await fetch(`/media/seq/${this.name}/manifest.json`)).json();
    this.n = m[this.set].n;
    this.blobs = new Array(this.n);
    for (let k = 0; k < PARALLEL; k++) this.fetchOne();
  }

  private fetchOne() {
    if (this.next >= this.n) return;
    const i = this.next++;
    fetch(this.url(i))
      .then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
      .then((b) => { this.blobs[i] = b; if (this.keep.has(i)) this.decode(i); })
      .catch(() => { /* a missing frame is skipped: the nearest one is shown */ })
      .finally(() => this.fetchOne());
  }

  /** frame position 0…1 → index */
  index(f: number) { return Math.round(Math.min(Math.max(f, 0), 1) * Math.max(this.n - 1, 0)); }

  /** keep the window around `center` (+ a few extra frames, e.g. the ends a dissolve needs) decoded, free the rest */
  want(center: number, extra: number[] = []) {
    if (!this.n) return;
    if (center === this.center && extra.join() === this.extra.join() && this.keep.size) return;
    this.center = center; this.extra = extra;
    this.keep.clear();
    for (let d = -this.window; d <= this.window; d++) { const i = center + d; if (i >= 0 && i < this.n) this.keep.add(i); }
    extra.forEach((i) => this.keep.add(Math.min(Math.max(i, 0), this.n - 1)));
    // nearest first
    [...this.keep].sort((a, b) => Math.abs(a - center) - Math.abs(b - center)).forEach((i) => this.decode(i));
    this.bitmaps.forEach((bmp, i) => { if (!this.keep.has(i)) { this.bitmaps.delete(i); this.trash.push(bmp); } });
    this.sweep();
  }

  /** forget every decoded frame (the chapter is far away) */
  release() {
    this.keep.clear();
    this.bitmaps.forEach((b) => this.trash.push(b));
    this.bitmaps.clear();
    this.sweep();
  }

  /** the decoded frame nearest to `i` */
  get(i: number) {
    const exact = this.bitmaps.get(i);
    if (exact) return exact;
    let best: ImageBitmap | null = null, gap = Infinity;
    this.bitmaps.forEach((bmp, k) => { const d = Math.abs(k - i); if (d < gap) { gap = d; best = bmp; } });
    return best as ImageBitmap | null;
  }

  private decode(i: number) {
    const blob = this.blobs[i];
    if (!blob || this.bitmaps.has(i) || this.pending.has(i)) return;
    this.pending.add(i);
    createImageBitmap(blob)
      .then((bmp) => {
        if (!this.keep.has(i)) { bmp.close(); return; }
        this.bitmaps.set(i, bmp);
        this.onFrame?.();
      })
      .catch(() => { /* broken frame: skipped */ })
      .finally(() => this.pending.delete(i));
  }

  /** closing bitmaps is not free: between frames, never inside a scroll update */
  private sweep() {
    if (!this.trash.length || this.sweeping) return;
    this.sweeping = true;
    // a few at a time, inside the idle time the browser offers (a burst of closes would be one long task)
    const run = (deadline?: IdleDeadline) => {
      this.sweeping = false;
      let n = 0;
      while (this.trash.length && (n++ < 2 || (deadline && deadline.timeRemaining() > 4))) this.trash.pop()!.close();
      this.sweep();
    };
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 500 }); else setTimeout(run, 80);
  }

  /** decoded bitmaps right now (QA: the memory window) */
  get decoded() { return this.bitmaps.size; }
}
