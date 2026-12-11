/**
 * Image sequences for the film player (motion/film.ts):   npm run seq [name …]
 *   media-src/<name>.mp4  →  public/media/seq/<name>/d/0001.webp … (desktop, ≤ 1600 w, 72 frames)
 *                            public/media/seq/<name>/m/0001.webp … (phones, 640 × 960 portrait crop, 36 frames)
 *                            public/media/seq/<name>/manifest.json  { d: {w, h, n}, m: {w, h, n} }
 * Dropping in a better clip under the same name and re-running is all it takes. Optional per-clip settings in
 * media-src/<name>.json override the defaults below: { "from": 0–1, "to": 0–1 (part of the clip), "focus": 0–1 (x of
 * the subject, for the phone crop) }.
 * Budgets (site-media skill): ≤ 3 MB per sequence on desktop, ≤ 1.2 MB on phones. Over budget → lower the WebP quality
 * (down to 50), then the resolution, until it fits.
 * Needs ffmpeg. media-src/ is not in git (large): docs/media-credits.md says where every clip comes from.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const NAMES = ['grind', 'espresso', 'milk', 'cold', 'steam'];
const DEFAULTS = {
  grind: { from: 0, to: 0.56, focus: 0.5 },
  espresso: { from: 0, to: 1, focus: 0.56 },
  milk: { from: 0, to: 1, focus: 0.55 },
  cold: { from: 0, to: 1, focus: 0.5 },
  steam: { from: 0, to: 1, focus: 0.55 },
};
const SETS = {
  d: { frames: 72, width: 1600, height: 900, quality: 80, budget: 3 * 1024 * 1024 },
  m: { frames: 36, width: 640, height: 960, quality: 74, budget: 1.2 * 1024 * 1024 },
};

const names = process.argv.slice(2).length ? process.argv.slice(2) : NAMES;
const run = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
const duration = (file) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString());
const sizeOf = (dir) => readdirSync(dir).reduce((n, f) => n + statSync(join(dir, f)).size, 0);

for (const name of names) {
  const src = join('media-src', `${name}.mp4`);
  if (!existsSync(src)) { console.warn(`skip ${name}: ${src} is missing`); continue; }
  const own = existsSync(join('media-src', `${name}.json`)) ? JSON.parse(readFileSync(join('media-src', `${name}.json`), 'utf8')) : {};
  const { from, to, focus } = { from: 0, to: 1, focus: 0.5, ...DEFAULTS[name], ...own };
  const total = duration(src);
  const start = total * from, span = total * (to - from);
  const out = join('public', 'media', 'seq', name);
  const manifest = {};

  for (const [key, set] of Object.entries(SETS)) {
    const dir = join(out, key);
    let { width, height, quality } = set;
    for (;;) {
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(dir, { recursive: true });
      // phones: a portrait crop around the subject (the clip is scaled to the crop height first)
      const frame = key === 'm'
        ? `scale=-2:${height}:flags=lanczos,crop=${width}:${height}:(iw-${width})*${focus}:0`
        : `scale=${width}:${height}:flags=lanczos:force_original_aspect_ratio=increase,crop=${width}:${height}`;
      run(['-ss', String(start), '-t', String(span), '-i', src, '-an',
        '-vf', `fps=${set.frames}/${span},${frame}`, '-frames:v', String(set.frames),
        '-c:v', 'libwebp', '-quality', String(quality), '-compression_level', '6', join(dir, '%04d.webp')]);
      const bytes = sizeOf(dir);
      if (bytes <= set.budget) {
        manifest[key] = { w: width, h: height, n: readdirSync(dir).length };
        console.log(`${name}/${key}: ${manifest[key].n} frames ${width}×${height} q${quality} · ${(bytes / 1024).toFixed(0)} KB`);
        break;
      }
      if (quality > 50) quality -= 6;
      else { width = Math.round(width * 0.9 / 2) * 2; height = Math.round(height * 0.9 / 2) * 2; quality = set.quality - 12; }
    }
  }
  writeFileSync(join(out, 'manifest.json'), `${JSON.stringify(manifest)}\n`);
}
