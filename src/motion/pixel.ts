/**
 * Pixel effects on a 2D canvas (no three): the same vocabulary as the stage's retro pass (stage/retro.ts).
 *   block   draw the picture into a small offscreen canvas (1 / block of the size, smoothing on = the average colour of
 *           each block), then upscale it with imageSmoothingEnabled = false → a mosaic
 *   mix     a second picture replaces the first block by block in 4×4 Bayer order (t 0…1) → the pixel dissolve
 * A source is a decoded picture, 'clear' (transparent: what is under the canvas shows) or { flat: css colour }.
 */
export type Picture = ImageBitmap | HTMLImageElement | HTMLCanvasElement;
export type Source = Picture | 'clear' | { flat: string } | null;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const size = (p: Picture) => (p instanceof HTMLImageElement ? [p.naturalWidth, p.naturalHeight] : [p.width, p.height]);

/** draw `src` to cover a w × h box; fx / fy = focal point 0…1 */
export function paint(ctx: CanvasRenderingContext2D, src: Source, w: number, h: number, fx = 0.5, fy = 0.5) {
  if (!src || src === 'clear') return;
  if ('flat' in src) { ctx.fillStyle = src.flat; ctx.fillRect(0, 0, w, h); return; }
  const [iw, ih] = size(src);
  if (!iw || !ih) return;
  const s = Math.max(w / iw, h / ih);
  const dw = iw * s, dh = ih * s;
  ctx.drawImage(src, (w - dw) * fx, (h - dh) * fy, dw, dh);
}

/** the dissolve mask: a 4 × 4 Bayer tile (opaque where the value is below tq), repeated by the canvas itself */
const tiles: HTMLCanvasElement[] = [];
function pattern(ctx: CanvasRenderingContext2D, tq: number) {
  let tile = tiles[tq];
  if (!tile) {
    tile = tiles[tq] = document.createElement('canvas');
    tile.width = tile.height = 4;
    const g = tile.getContext('2d')!;
    const img = g.createImageData(4, 4);
    BAYER.forEach((v, i) => { if (v < tq) img.data[i * 4 + 3] = 255; });
    g.putImageData(img, 0, 0);
  }
  return ctx.createPattern(tile, 'repeat')!;
}

export class Pixelator {
  private ctx: CanvasRenderingContext2D;
  private small = document.createElement('canvas');
  private sctx = this.small.getContext('2d')!;
  private other = document.createElement('canvas');
  private octx = this.other.getContext('2d')!;
  focus: [number, number] = [0.5, 0.5];

  constructor(readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  /** a: the picture · b: the picture that replaces it (t 0…1, Bayer order) · block: mosaic size in canvas pixels */
  draw(a: Source, b: Source = null, t = 0, block = 1) {
    const { canvas, ctx } = this;
    const cw = canvas.width, ch = canvas.height;
    const [fx, fy] = this.focus;
    ctx.clearRect(0, 0, cw, ch);
    const tq = Math.round(Math.min(Math.max(t, 0), 1) * 16);           // 17 dissolve states
    const one = !b || tq === 0 ? a : tq === 16 ? b : null;
    if (block <= 1.01 && one !== null) {
      ctx.imageSmoothingEnabled = true;
      paint(ctx, one, cw, ch, fx, fy);
      return;
    }
    const bq = Math.max(1, Math.round(block));                          // whole blocks: fewer canvas sizes, fewer redraws
    const sw = Math.max(1, Math.round(cw / bq)), sh = Math.max(1, Math.round(ch / bq));
    for (const c of [this.small, this.other]) if (c.width !== sw || c.height !== sh) { c.width = sw; c.height = sh; }
    const { sctx, octx } = this;
    sctx.globalCompositeOperation = 'source-over';
    sctx.imageSmoothingEnabled = true;
    sctx.clearRect(0, 0, sw, sh);
    if (one !== null) paint(sctx, one, sw, sh, fx, fy);
    else {
      paint(sctx, a, sw, sh, fx, fy);
      // the incoming picture, cut to the blocks whose Bayer value is below t
      octx.globalCompositeOperation = 'source-over';
      octx.imageSmoothingEnabled = true;
      octx.clearRect(0, 0, sw, sh);
      paint(octx, b, sw, sh, fx, fy);
      const mask = pattern(octx, tq);
      octx.globalCompositeOperation = 'destination-in';
      octx.fillStyle = mask; octx.fillRect(0, 0, sw, sh);
      octx.globalCompositeOperation = 'source-over';
      // blocks of `a` that `b` replaces must go even where `b` is transparent ('clear')
      sctx.globalCompositeOperation = 'destination-out';
      sctx.fillStyle = mask; sctx.fillRect(0, 0, sw, sh);
      sctx.globalCompositeOperation = 'source-over';
      sctx.drawImage(this.other, 0, 0);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.small, 0, 0, cw, ch);
  }
}

/**
 * A boundary between two pictures at position 0 of `d` (−span … +span, in any unit): the block size grows to `max` at the
 * boundary and the Bayer swap happens around it — mosaic up → swap → mosaic down. Pure function: it reverses.
 */
export function dissolve(d: number, span: number, max = 32) {
  const w = Math.max(0, 1 - Math.abs(d) / span);
  const t = Math.min(Math.max((d / span + 0.4) / 0.8, 0), 1);
  return { block: 1 + (max - 1) * w * w, t, active: w > 0 };
}
