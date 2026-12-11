/**
 * Renders the stills of the 3D act from the running dev server (`npm run dev`, dev-only `?poster=` switch):
 *   hero-pixel(-m).png    the act's very first frame at 1/8, one texel per pixel: the LCP poster / no-JS picture
 *   hero-real(-m).webp    the photoreal bean: the css tier pixelates it by the same steps the act takes
 *   dessert-<id>.webp     each dessert photoreal on its turntable: css tier + no-JS
 *   ../../og.jpg          the 1200 × 630 share image (logo + name), drawn from public/favicon.svg and the site fonts
 * Re-run after changing the act, its tokens or its camera. Output: public/media/img/.
 *   node scripts/shoot-stills.mjs [http://localhost:4321]
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch } from './qa-browser.mjs';

const base = process.argv[2] ?? 'http://localhost:4321';
const out = 'public/media/img';
const tmp = mkdtempSync(join(tmpdir(), 'stills-'));
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
// only the canvas: the page around it is hidden (the shot is of the act alone)
const css = 'body *:not(.stage-host, .stage-host *, :has(.stage-host)) { visibility: hidden !important; } .stage-host, .stage-host * { visibility: visible !important; }';

// render scale 1.5 = what a typical screen draws (min(devicePixelRatio, 1.5)); the 1/8 target then has these texels
const shots = [
  { name: 'hero', poster: 'hero-pixel', vw: 1440, vh: 900, dpr: 1.5, sel: '#story .stage-host', make: (f) => ff('-i', f, '-vf', 'scale=iw/8:ih/8:flags=neighbor', join(out, 'hero-pixel.png')) },
  { name: 'hero-m', poster: 'hero-pixel', vw: 390, vh: 844, dpr: 1.5, sel: '#story .stage-host', make: (f) => ff('-i', f, '-vf', 'scale=iw/8:ih/8:flags=neighbor', join(out, 'hero-pixel-m.png')) },
  { name: 'real', poster: 'hero-real', vw: 1440, vh: 900, dpr: 1.5, sel: '#story .stage-host', make: (f) => ff('-i', f, '-vf', 'scale=1920:-2:flags=lanczos', '-c:v', 'libwebp', '-quality', '78', join(out, 'hero-real.webp')) },
  { name: 'real-m', poster: 'hero-real', vw: 390, vh: 844, dpr: 2, sel: '#story .stage-host', make: (f) => ff('-i', f, '-c:v', 'libwebp', '-quality', '76', join(out, 'hero-real-m.webp')) },
  ...['cheesecake', 'tiramisu'].map((id) => ({
    name: id, poster: id, vw: 1024, vh: 1347, dpr: 1, sel: '#desserts .stage-host', scroll: '#desserts',
    make: (f) => ff('-i', f, '-vf', 'scale=1000:1000:flags=lanczos', '-c:v', 'libwebp', '-quality', '80', join(out, `dessert-${id}.webp`)),
  })),
];

const browser = await launch();
for (const s of shots) {
  const ctx = await browser.newContext({ viewport: { width: s.vw, height: s.vh }, deviceScaleFactor: s.dpr });
  await ctx.addInitScript(() => sessionStorage.setItem('site-intro', '1'));
  const page = await ctx.newPage();
  await page.goto(`${base}/en/?tier=full&poster=${s.poster}`, { waitUntil: 'load' });
  if (s.scroll) await page.evaluate((q) => document.querySelector(q).scrollIntoView({ block: 'start', behavior: 'instant' }), s.scroll);
  // the stage starts at the first interaction: move until the act draws
  for (let i = 0; !(await page.locator(`${s.sel}.is-drawing`).count()); i++) {
    if (i > 60) throw new Error(`${s.name}: the act never drew`);
    await page.mouse.move(10 + (i % 2) * 20, 10);
    await page.waitForTimeout(500);
  }
  await page.addStyleTag({ content: css });
  await page.waitForTimeout(1500);
  const file = join(tmp, `${s.name}.png`);
  await page.locator(s.sel).screenshot({ path: file });
  s.make(file);
  await ctx.close();
  console.log(`${s.name} ✓`);
}

// the share image: no page of the site, so it is set here (colours = tokens.css: --deep, --cream, --latte, --caramel)
const font = (f) => `data:font/woff2;base64,${readFileSync(f).toString('base64')}`;
const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await og.setContent(`<!doctype html><html><head><style>
  @font-face { font-family: px; src: url(${font('node_modules/@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2')}); }
  @font-face { font-family: rx; font-weight: 160 700; src: url(${font('node_modules/@fontsource-variable/readex-pro/files/readex-pro-arabic-wght-normal.woff2')}); unicode-range: U+0600-06FF; }
  @font-face { font-family: rx; font-weight: 160 700; src: url(${font('node_modules/@fontsource-variable/readex-pro/files/readex-pro-latin-wght-normal.woff2')}); unicode-range: U+0000-00FF, U+2014; }
  html, body { margin: 0; width: 1200px; height: 630px; background: #1A0D07; color: #FFF5E1; overflow: hidden; }
  body { display: grid; grid-template-columns: 360px 1fr; align-items: center; gap: 64px; padding: 0 96px; box-sizing: border-box;
         background-image: linear-gradient(rgba(195,154,112,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(195,154,112,.06) 1px, transparent 1px);
         background-size: 24px 24px; }
  img { width: 360px; height: 360px; }
  h1 { font: 44px/1.35 px; margin: 0 0 28px; letter-spacing: 2px; }
  p { margin: 0; font-family: rx; }
  .ar { font-size: 46px; font-weight: 700; color: #C39A70; margin-bottom: 22px; text-align: left; }
  .line { font-size: 26px; color: #D1C7B5; }
  .bar { display: flex; gap: 6px; margin-top: 34px; } .bar i { width: 28px; height: 14px; background: #A06738; }
</style></head><body>
  <img src="data:image/svg+xml;base64,${readFileSync('public/favicon.svg').toString('base64')}" alt="">
  <div><h1>COFFEE<br>WIZARD</h1><p class="ar" dir="rtl">كوفي ويزرد</p><p class="line">From bean to cup — من الحباية للفنجان</p>
  <div class="bar">${'<i></i>'.repeat(12)}</div></div>
</body></html>`, { waitUntil: 'load' });
await og.evaluate(() => document.fonts.ready);
await og.screenshot({ path: join(tmp, 'og.png') });
ff('-i', join(tmp, 'og.png'), '-q:v', '3', 'public/og.jpg');
console.log('og ✓');

await browser.close();
rmSync(tmp, { recursive: true });
for (const f of ['hero-pixel.png', 'hero-pixel-m.png', 'hero-real.webp', 'hero-real-m.webp', 'dessert-cheesecake.webp', 'dessert-tiramisu.webp', '../../og.jpg'])
  console.log(f.padEnd(26), `${(statSync(join(out, f)).size / 1024).toFixed(0)} KB`);
