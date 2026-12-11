import { Color } from 'three';

let reader: CanvasRenderingContext2D | null = null;   // one CPU-backed 1×1 canvas: a readback is then cheap

/** Reads a semantic colour token as a three.js Color (display space, no conversion) — no hex in shaders. */
export function token(name: string, scope: Element, mixWith?: [string, number]) {
  const probe = document.createElement('i');
  probe.style.color = mixWith
    ? `color-mix(in srgb, var(${name}) ${mixWith[1]}%, var(${mixWith[0]}))`
    : `var(${name})`;
  scope.append(probe);
  const ctx = (reader ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!);
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = getComputedStyle(probe).color;
  ctx.fillRect(0, 0, 1, 1);
  probe.remove();
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return new Color().setRGB(r / 255, g / 255, b / 255);
}
