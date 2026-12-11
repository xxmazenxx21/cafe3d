# «من الحباية للفنجان — Bean to Cup: Press Start» — treatment

Showcase page for an invented café, **Coffee Wizard / كوفي ويزرد** (Mansoura). It is used to pitch café websites, so the
content is final demo content. The idea in one line: **the page boots like an old console game, starts low-res and
pixelated, and "upgrades" to photoreal as you scroll.** Pixel effects are also the transitions between scenes.

No console trademarks anywhere: no logos, no boot sounds, no controller symbols, no console names. No sound at all.

## Layers

| Layer | What | Code |
| ----- | ---- | ---- |
| 3D stage | ONE WebGL renderer (shared stage). ONE act module `bean-to-cup` with two hosts: the hero bean and the dessert turntable (same retro pass, same bean / dessert builders, built once) | `stage/acts/bean-to-cup.ts`, `stage/retro.ts`, `stage/models.ts` |
| Film | one sticky 2D canvas behind the four drink chapters (grind · espresso · milk · cold) + one for the final steam. Frames from WebP sequences, frame = f(scroll) on the gsap ticker, pixelation + Bayer dissolve drawn in 2D | `motion/film.ts`, `scenes/film.ts`, `scenes/finale.ts` |
| DOM | every word, price and button. Text sits on a scrim (`.panel` or a gradient), never in a canvas | `views/home/*.astro` |

The retro look is one module (`stage/retro.ts`) whose every effect takes a 0→1 intensity:

| Effect | How | Intensity 1 → 0 |
| ------ | --- | --------------- |
| render scale | the world is drawn into one of four pre-allocated targets: 1/8 · 1/4 · 1/2 (no MSAA, nearest upscale) · 1/1 (MSAA 4) | discrete steps, a pixel-sort glitch at each step |
| vertex snap | `onBeforeCompile`: clip-space xy snapped to the 1/8 grid | mix → 0 |
| affine UVs | uv × w in the vertex shader, ÷ w in the fragment shader (perspective correction cancelled) | mix → 0 |
| 15-bit colour + ordered dither | finish pass: 4×4 Bayer offset, quantize to 32 levels per channel | mix → 0 |
| short fog | three `Fog`, near / far pulled in | far → 60 m |
| pixel-sort glitch | finish pass: rows in a moving band smear along x by luminance | a pulse at every step |

The film player uses the same vocabulary in 2D: block size (draw the frame into a small offscreen canvas, upscale with
`imageSmoothingEnabled = false`) and a Bayer-ordered block mask for dissolves.

**Pixel dissolve** (every hand-off between clips): mosaic up on the outgoing clip (block 1 → 32 px) → the incoming clip's
blocks replace the outgoing ones in 4×4 Bayer order → mosaic down on the incoming clip (32 → 1 px). It also hides the
different backgrounds and lighting of the clips. Pure function of the scroll: it reverses.

## Palette (tokens.css)

cream `#FFF5E1` (page) · espresso `#482210` (text, dark sections) · deep `#1A0D07` (night sections) · latte `#C39A70` ·
ONE accent caramel `#A06738`. Caramel on cream is 4.3:1 → large text / UI only. Every text pair is listed with its
contrast ratio in `tokens.css`.

## Type

Readex Pro (variable, Arabic + Latin) for all copy. Press Start 2P (Latin only) for micro-labels, numbers, prices, the
HUD and the boot text — never Arabic. Prices are Latin digits in the pixel font in both languages (`<bdi>`).

## Sections

Scroll lengths are for the JS + motion version (`.js:not(.reduce)`); the no-JS / reduced-motion version is plain flow.
`lvh` = large viewport height. No pins: CSS sticky only.

### 0 · Boot (once per session, ≈1.5 s, skippable)

- Black (deep) screen. The logo and the words "COFFEE WIZARD" assemble from chunky pixels: the SVG and the pixel-font
  title are drawn once into a small canvas, sampled into a block grid, and every block flies in from a random spot.
- A pixel loading bar fills with **real progress**: fonts, the hero poster, the first grind frame, the motion chunks.
  Line under it: "A WIZARD IS BREWING…".
- At 100 % (and ≥ 1.5 s): «اسحب لتحت وابدأ» / "SCROLL TO START" blinks for a beat, then the boot screen leaves through a
  Bayer pixel dissolve. Any key, click, wheel or touch skips it at once.
- Layer: DOM + one 2D canvas (`components/Preloader.astro`, `scenes/preloader.ts`). Reduced motion / no JS: not shown.
- Budget: everything before the boot ends ≤ 1.5 MB (fonts ≈ 150 KB, JS ≈ 130 KB, hero poster ≈ 15 KB, one frame).

### 1 · Hero — pixel → real (`#story`, 300 lvh, sticky view)

- On screen: one coffee bean spins over a tiled floor in a foggy low-poly world (instanced beans drift in the fog).
- Layer: 3D stage, act `bean-to-cup` · host `hero`. Bridge `hero.p` = progress 0…1 of the section.
- Pixel state by scroll `p`: 0–0.14 **1/8** (snap 1, dither 1, fog close) · 0.14 → **1/4** · 0.30 → **1/2** · 0.46 → **1/1**
  (each with a glitch pulse) · snap / affine / dither / fog fade continuously to 0 by 0.62 · 0.62–0.78 photoreal
  hold: PBR roasted bean, clear-coat, soft rim light, studio backdrop · 0.78–1: the bean falls out of frame while the
  film dissolves in over it (the film wrapper overlaps the last 100 lvh of the hero).
- The low-poly bean (16 × 10 segments) is swapped for the smooth one (96 × 64) at the 1/2 → 1/1 step, inside the glitch.
- DOM: eyebrow «كافيه · كوفي ويزرد» · H1 «من الحباية للفنجان» · sub · CTAs (WhatsApp / menu), at the start side on a
  gradient scrim, visible from the first paint (LCP), fades out 0.30–0.40. HUD (pixel font, bottom end corner):
  "GFX 1/8" → "GFX HD".
- Mobile framing: the bean sits in the upper half (lens shift), text at the bottom on the scrim.
- Poster / LCP: `hero-pixel.png` — the act at p = 0, 1/8 resolution, shown with `image-rendering: pixelated`
  (≈ 15 KB). It is what the stage draws at p = 0, so the hand-off to WebGL is invisible.
- Reduced motion: the stage draws the photoreal bean, still (no spin, no glitch, effects at 0), text in place.
- css tier: `hero-real.webp` still, pixelated by the 2D helper with the same steps as the scroll.
- No JS: the pixel poster + all text.

### 2–5 · The film (one sticky 2D canvas, four chapters of 240 lvh)

| Chapter | id | Clip (Mixkit, Free License) | DOM |
| ------- | -- | --------------------------- | --- |
| Grind «بنطحن البن طازة» | `#grind` | beans falling into a grinder (4985) | caption panel, start side |
| Espresso «شوت إسبريسو مظبوط» | `#drinks` | espresso shot into a glass (3571) | caption + signature-drink cards (menu items tagged `signature`) at the end side |
| Milk «لبن مظبوط ورسمة على الوش» | `#milk` | latte art pour (810) | caption panel |
| Cold «ولو الجو حر… ساقع ومتلّج» | `#cold` | milk poured over iced coffee (796) | caption panel |

- Each chapter: dissolve-in 0–0.12 · frames play 0.08–0.92 · caption holds 0.18–0.82 · dissolve-out 0.88–1 into the next.
- The first chapter dissolves in over the hero; the last dissolves out to the flat deep colour the desserts start on.
- Frames: desktop `d/` ≤ 1600 w (72 frames), phones `m/` 640 × 960 portrait crop (36 frames). Each sequence loads when its
  chapter is ≈ 1 viewport away; a window of ±24 desktop frames (±12 phone frames — the same time span) is kept decoded as
  ImageBitmaps, the rest are closed (iOS Safari memory).
- Scrim: a gradient from the start side + the caption `.panel`. AA checked on the brightest frame.
- Reduced motion: chapters in flow, one key still per chapter (the middle frame), fade in on enter. No dissolves.
- css tier: identical to full (the film is 2D). No JS: the key stills in flow + every caption and card.
- Budgets: ≤ 3 MB per sequence desktop, ≤ 1.2 MB phone. `npm run seq` lowers quality, then resolution, until it fits.

### 6 · Desserts — character select (`#desserts`, 100 lvh + 60 lvh of scroll-in)

- On screen: a turntable on the deep colour. The selected dessert stands on it photoreal; the other one waits to the
  side as a low-poly 1/8 pixel version (its own layer: own targets, own intensity, composited in the finish pass).
- Switching (two pixel-bordered "player" buttons): the outgoing dessert steps 1 → 1/2 → 1/4 → 1/8, the incoming one
  1/8 → 1/4 → 1/2 → 1, glitch at each step; they trade places. Time-driven (≈ 1.1 s), not scroll.
- Effects: cocoa dust falls on the tiramisu (instanced quads, motion in the vertex shader); sauce drips slowly down the
  cheesecake's back arc (instanced drops, vertex shader).
- Stats as pixel bars, objective only: layers (count), coffee (yes / no), flavours (count). Price (pixel font) and
  «اطلب» → WhatsApp with that item (and flavour).
- Models: procedural stand-ins (TODO(model): replace with scanned `cheesecake.glb` / `tiramisu.glb` when available).
- Reduced motion: the switch cuts with a cross-fade, effects at 0, the dust and drips stand still.
- css tier: photoreal stills of both desserts (`dessert-cheesecake.webp`, `dessert-tiramisu.webp`); the 2D helper
  pixelates the waiting one. No JS: both stills + both cards, side by side.

### 7 · Menu — inventory (`#menu`)

- Pure DOM, fully readable without JS. Pixel-bordered slots in a grid; category tabs (All · Hot · Iced · Desserts) are
  buttons that filter (JS); without JS every category is shown under its own heading. Prices in the pixel font. Every
  size has its own order link → WhatsApp with item + size.

### 8 · Space (`#space`)

- Five stock interior photos (Pexels). Each reveals mosaic → sharp when it enters (2D canvas over the `<img>`, 48 → 1 px
  in five steps, ≈ 0.7 s). No JS / reduced motion: sharp photos.

### 9 · Branches — save point (`#branches`)

- One branch «المنصورة». A "SAVE POINT" card: pixel crystal (inline SVG + a slow CSS pulse), hours per weekday from
  `branches.ts`, a plain Google Maps link (search "Mansoura, Egypt"). No iframe.

### 10 · Final — continue? (`#order`, 200 lvh, sticky)

- On screen: the steaming-cup clip (Mixkit 43935) on the 2D player, dissolving in from blocks. «تكمل؟» / "CONTINUE?"
  with a blinking pixel cursor next to «اطلب على واتساب», sub «ابعتلنا طلبك على واتساب.»
- Reduced motion / no JS: the key still + text.

### Achievements

Small pixel toasts, max 4 per visit, `aria-live="polite"`, off under reduced motion: first espresso shot (espresso
chapter), latte art (milk chapter), first dessert switch, menu reached.

## Assets, licenses, budgets

| Asset | Source | License | Budget |
| ----- | ------ | ------- | ------ |
| `media/seq/{grind,espresso,milk,cold,steam}/{d,m}/` | Mixkit clips 4985 · 3571 · 810 · 796 · 43935 | Mixkit Stock Video Free License | ≤ 3 MB desktop / ≤ 1.2 MB phone each |
| `assets/media/space-*.jpg` (5) | Pexels | Pexels License | ≤ 2400 px source, Astro outputs webp |
| `media/img/hero-pixel.png`, `hero-real.webp`, `dessert-*.webp` | renders of our own act | ours | ≤ 120 KB each |
| `og.jpg` 1200 × 630, `favicon.svg` | the client logo | client | — |
| models | procedural (code) | ours | — |

Initial load ≤ 1.5 MB before the boot ends; ≤ 4 MB desktop / ≤ 2 MB phone before scrolling. Per act ≤ 60 draw calls.
