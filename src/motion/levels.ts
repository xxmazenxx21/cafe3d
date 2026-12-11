/**
 * The old-console → photoreal "graphics upgrade" as numbers (no three: scenes and acts both read it).
 * level 0 = 1/8 resolution, full vertex snap, 15-bit dither · level 1 = photoreal.
 */
export const STEPS = [1 / 8, 1 / 4, 1 / 2, 1] as const;
const THRESHOLDS = [0.16, 0.44, 0.72];          // level at which each render-scale step up happens
const GLITCH_SPAN = 0.035;

export const smooth = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

/** level 0…1 → render step (index into STEPS), effect intensity k (1 = full old console) and a glitch pulse at each step */
export function retroLevel(level: number) {
  const l = Math.min(Math.max(level, 0), 1);
  const step = THRESHOLDS.filter((t) => l >= t).length;
  const k = 1 - smooth(0, 0.86, l);
  const glitch = Math.max(...THRESHOLDS.map((t) => 1 - Math.abs(l - t) / GLITCH_SPAN), 0);
  return { step, k, glitch };
}

/** the hero: scroll progress p → level (0 at the top of the page, photoreal from p = 0.62) */
export const heroLevel = (p: number) => Math.min(Math.max((p - 0.05) / 0.57, 0), 1);
