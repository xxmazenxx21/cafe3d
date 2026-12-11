---
name: site-motion
description: The site's animation system — GSAP + ScrollTrigger + Lenis, the data-attribute motion API, scenes, the shared three.js stage (acts, bridge, prepare step), the media toolkit (scroll-driven image sequences on a 2D canvas, pixel dissolves, the retro → photoreal pass, mouse depth layers), RTL/Arabic rules, the quality policy (full experience for every visitor) and performance rules. Use for ANY animation, scroll effect, transition, hover or micro-interaction, 3D, or motion bug on this website.
---

# Motion System

Code = source of truth: `src/motion/**` + `src/components/Preloader.astro` (the boot screen) + `src/views/home/*`.
The chain: a scene (`scenes/x.ts`) → `stage/bridge.ts` → an act (`stage/acts/x.ts`). The page has ONE act,
`acts/bean-to-cup.ts`, with two hosts (hero · desserts); the page storyboard is `docs/bean-to-cup-treatment.md`.
`reference.md` = scene patterns. Step-by-step recipes: `docs/starter-notes.md`.
Media sourcing / optimizing = skill **site-media**.

## Direction

Apple-product-page techniques: scroll-driven footage, media that expands to full screen, sticky full-bleed media, a
real-time 3D layer, huge staged type. Calm, confident, smooth. Entrances `expo.out` 0.8–1.4 s · scrubbed scenes `none` ·
UI feedback 0.2–0.3 s. One orchestrated moment per section — never a fade-up on every element.

**Creative freedom:** the goal is a jaw-dropping, Awwwards-level experience. You are free to create your own animations,
scenes, shaders and 3D acts, and to source your own footage, models and textures. Only rule for external files: a clear
free license (**site-media**) + a row in `docs/media-credits.md`.

## Wiring (already in place)

1. `BaseLayout` `<head>` boot script: adds `.js`, adds `.intro-seen` (intro already played this session).
   Failsafe: at `DOMContentLoaded` it removes `.js` if the motion module never ran (`html.motion-boot` missing —
   download failed, script error, no ES modules). Module scripts always run before that event, so it can never
   fire on a healthy browser, however slow the network.
2. `base.css` hides ONLY what JS reveals: `.js [data-reveal] / [data-split] / [data-intro]`.
3. `initForms(); initMotion();` → `env = { rtl, dir, desktop, reduce, tier }`, Lenis on `gsap.ticker` (unless `reduce`),
   globals, then every `[data-scene]` lazy-loaded in DOM order, then `ScrollTrigger.refresh()`.
   `env.tier` = `full | css` (also on `<html data-tier>`): `css` ONLY when WebGL2 is unavailable, or later when
   the context is lost. `env.desktop` (≥ 1024px + a mouse) gates pointer-only effects, never quality.

## Quality policy (CLAUDE.md)

Every visitor gets the same full experience at the highest quality, on every device. No `saveData` / cores /
memory / GPU-name / "mobile" branch, no `setQuality`, no "lite" variant of a scene, shader or act, no
visitor-facing motion toggle. The css fallback exists only without WebGL, and even there every GSAP scene and
Lenis run. Smoothness = the stage's dynamic render scale only.
**The one exception is the visitor's own OS setting** `prefers-reduced-motion`, read ONCE in `motion/index.ts` →
`env.reduce` (+ `html.reduce`): static composed frames — no Lenis, no intro, no scrub, no sticky holds; the globals
show everything at once. The tier stays `full` and the stage still draws: an act cuts from state to state (camera
cut + cross-fade) instead of gliding. Scenes read `env.reduce`; never read the media query anywhere else.

## Global data-* API (globals ignore anything inside a [data-scene])

| Attribute / element | Effect | Notes |
| ------------------- | ------ | ----- |
| `data-reveal` = up · fade · scale · clip | enters once at 85% in view | use sparingly |
| `data-split` = words · lines | words / lines rise from a mask | NEVER chars (Arabic) |
| `data-intro` | hidden until its scene reveals it on load | hero headline only |
| `data-draw` · `data-draw="scrub"` | SVG stroke draws once / with scroll | |
| `data-parallax="0.15"` | drifts on scroll | desktop |
| `data-depth="0.4"` (inside `[data-depth-scene]`) | layer moves opposite to the mouse × depth | desktop |
| `data-magnetic` | leans toward the pointer | desktop |
| `data-spotlight` | soft light follows the pointer | desktop |
| `.site-header` | hide on scroll down / show on up / solid after 80px | |

## 3D layer — `src/motion/stage/` (three.js + GLSL)

- **One renderer + one canvas per page** (`stage.ts`). Scenes never create their own. Each idea that draws is one
  **act** (`acts/*.ts`: `host`, `scene`, `camera`, `ready`, `update`, `resize`, `dispose`, optional `prepare`,
  `prerender`, `ratio`). One act may serve a whole page: a host that CSS keeps on screen (sticky) behind several
  sections is calmer than many small acts.
- **Scenes and acts talk through `bridge.ts`** (one plain object per act): scenes own scroll and write numbers; the act
  reads them every frame. **Scenes never import three.** Make the bridge values a pure function of the scroll
  position, so everything reverses.
- **The prepare step** (`prepare.ts` → `prepareWorld`): everything the GPU needs goes up BEFORE the host shows the
  canvas, never mid-scroll — `initTexture` for every texture, compile with the act's render target bound (the
  programs then match the real draw), then one draw of the whole world, frustum culling off, into a **1×1 render
  target** (uploads every geometry buffer). Objects that start hidden are made visible for that draw. `ready()` is
  false until it resolves.
- **Hand-off between acts**: the canvas moves into the host of the act that is MOST visible. While it paints there the
  host has `.is-drawing` — hide the section's DOM media with CSS on that class; when the canvas leaves, the DOM version
  is back (`near.ts keepDrawn` keeps it hidden if a cross-fade back would decode images mid-scroll). Two neighbouring
  acts meet on the same flat colour so the swap cannot be seen.
- **Adding an act** from a scene: `addAct(env, async () => (await import('../stage/acts/x')).createX(host))`, inside a
  `ScrollTrigger` `once` at `top 250%` when the section is below the fold. Host: `<div class="stage-host"
  aria-hidden="true">`. `addAct` does nothing on the css tier, and a failing act never breaks the page.
- **Lazy**: three.js is imported only after the visitor's FIRST INTERACTION (pointer move, touch, wheel, key, scroll).
  Shaders compile with `compileAsync`. This keeps the heaviest work out of page load; until then the DOM version shows.
- **Solid 3D**: the shared renderer has NO depth buffer. Models that need depth are drawn into the act's OWN
  `WebGLRenderTarget` (depth, MSAA, half-float if it blooms) in `prerender(renderer)`; its `scene` is one full-screen
  finish pass. Still one renderer. Flat layers: fix draw order with `renderOrder` + `depthTest: false`.
- **Bloom without an extra pass**: give that target mipmaps (`generateMipmaps`, `LinearMipmapLinearFilter`) and take a
  few `textureLod` taps in the finish shader.
- Colours: our own shaders work in display space (token colour in → same colour out); read them with `token()`
  (`acts/util.ts`), no hex in shaders. three's built-in materials and a `scene.background` drawn straight to the canvas
  are colour-managed: give them `color.convertSRGBToLinear()` (inside an own render target nothing is converted).
- Photo textures: `createImageBitmap(img, { imageOrientation: 'flipY' })` + `texture.flipY = false` — an `<img>`
  reports its layout size and breaks the upload on small screens. Reuse the section's own `<img>` (no second download).
- Budget per act: ≤ 60 draw calls; repeated parts are `InstancedMesh`es; motion in the vertex shader.
- **One loop**: rendering runs on `gsap.ticker`; it stops when the host is off screen or the tab is hidden.
- **The retro pass** (`stage/retro.ts`, numbers in `motion/levels.ts`): a `RetroLayer` renders its objects at 1/8 →
  1/4 → 1/2 → 1/1 (nearest-filtered targets, one MSAA top target) with `retroMaterial()` (vertex snap + affine UVs,
  intensity `k`); `finishPass()` adds ACES, 15-bit colour + Bayer dither in each layer's own texel grid, the
  pixel-sort glitch at a step, a mosaic (`uBlock`) and a fade to a flat colour (`uFade`). Every effect has a 0 → 1
  intensity; one `level` (0 old console … 1 photoreal) drives them all.
- **Two states only** (`tier.ts`): `full` = any browser with WebGL2 · `css` = no WebGL2, or the context was lost.
  Dev: force with `?tier=full|css`.
- **Dynamic render scale** (`stage.ts`) — the ONLY runtime adaptation: canvas pixel ratio from
  `min(devicePixelRatio, 1.5)` down to 0.75 in 0.125 steps, one decision per 60 rendered frames, judged by the
  MEDIAN frame gap. Slower than 22 ms → try one step down, keep it only if frames get ≥ 10% faster (otherwise
  the cause is not the GPU — a 30 fps Energy Saver cap, a busy main thread — so the full ratio comes back and is
  held). Faster than 18 ms → one step up; in between, below the top, it re-tries a step up every 8 windows.
  The canvas carries `data-ratio` (QA). Acts get the new size through `resize(width, height)`.
- **Context lost** → dispose, `env.tier = 'css'`, every section shows its DOM version; all GSAP scenes keep
  running. Slowness NEVER does this.
- **Dispose** on `pagehide`: geometries, materials, textures, `renderer.dispose()`, `forceContextLoss()`.
- **No text inside 3D.** The canvas is `aria-hidden` and carries no content: the page is complete with it removed.

## Footage — image sequences on a 2D canvas (never a scrubbed `<video>`)

- **`motion/film.ts` `Sequence`** — reads `public/media/seq/<name>/manifest.json` (made by `npm run seq`), picks the
  desktop `d/` or phone `m/` set (`BP.mobile`), fetches the frames as Blobs once near (`load()`), keeps a window of
  ±24 (phone ±12) frames decoded as ImageBitmaps (`want(i, extra)`), closes the rest a few at a time in idle time.
- **`motion/pixel.ts`** — `Pixelator.draw(a, b, t, block)`: cover-draws a picture as a mosaic (`block` px) and swaps to
  a second one block by block in 4 × 4 Bayer order (`t`, 17 states; the mask is a repeated 4 × 4 pattern).
  `dissolve(d, span, max)` = mosaic up → swap → mosaic down around a boundary: every cut between two pictures uses it.
- Redraw only when the frame, the dissolve state or the whole-block size changes (a string key), in `gsap.ticker`.
- css tier and no-WebGL: the same 2D canvas runs (it is not WebGL). Reduced motion / no JS: the key still per chapter.

## Boot screen

- **`Preloader.astro`** + `scenes/preloader.ts` — first visit per session, skippable (key · pointer · wheel · touch). The
  logo and the name are sampled into blocks that assemble; the bar shows REAL progress (fonts, the hero poster, the
  first film frame, the hero scene module); it leaves with a pixel dissolve and dispatches `site:intro-done`.

## Sticky screens — the pattern to copy

A tall section, a `position: sticky; top: 0; height: 100lvh` view inside it, and ONE scrubbed timeline
(`trigger: section, start: 'top top', end: 'bottom bottom'`). The scene adds `.is-scrub` to the root; the tall / sticky
layout lives under that class (or `.js`), so without JS the section is plain flow.
- Content that scrolls OVER the stuck view gets the negative margin (`.view + .next { margin-top: -100lvh }`), never the
  view itself: a sticky box with a negative end margin overhangs its section by that much and covers the next one.
- Prefer this over `pin`. Text near the bottom: pad by `100lvh - 100svh` (the mobile browser bar).
- Let content REST: map scroll to progress with plateaus, so each state holds before the next one.
- State that scroll hides is faded with `opacity` (never `autoAlpha`): it stays in the accessibility tree; toggle
  `pointer-events` with an `.is-active` class and scroll a focused link's card into place.
- Headings: `SplitText` words with `mask: 'words'`, `wordsClass: 'w'` (base.css gives `.w-mask` room for Arabic marks).
- A second layout for small / short screens goes in `gsap.matchMedia()` and flips a class.
- Heavy set-up far below the fold: `near.ts whenNear` / `idle`.

## Writing a new scene

```ts
// src/motion/scenes/my-scene.ts — markup: <section data-scene="my-scene">
import { gsap } from 'gsap';
import type { Scene } from '../index';

const scene: Scene = (root, env) => {
  const q = gsap.utils.selector(root);
  if (env.reduce) return;               // OS reduced motion: leave the composed (final) state. No device branch, ever.
  root.classList.add('is-scrub');
  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
  })
    .fromTo(q('.item'), { opacity: 0, x: 80 * env.dir }, { opacity: 1, x: 0 });
};
export default scene;
```

## Rules (non-negotiable)

1. Animate only `x, y, scale, rotation, opacity / autoAlpha`, `clip-path`, SVG strokes, canvas frames.
   Never width / height / top / left / margin (exception: accordion `height: 'auto'`).
2. CSS-hidden elements: animate with `fromTo` / `to` ending at `autoAlpha: 1`, never `gsap.from()`.
3. Never put a CSS `transform` on an element GSAP animates — wrap it.
4. Arabic: split by words or lines only. Never chars.
5. RTL: horizontal values × `env.dir`. Logos, photos and videos never mirror (a 3D framing may).
6. Quality policy: every visitor gets the full motion and 3D. Never read saveData, cores, memory or the GPU name;
   no quality tier, no motion toggle. The only fallback is the css tier. OS reduced motion → `env.reduce` only
   (composed frames; never read the media query yourself).
7. Mobile (< 1024px or touch): pins ≤ `+=180%` (sequences) / `+=100%` (others); no depth, magnetic, spotlight (they
   need a mouse); media at the right size for the screen (same look) — never a cheaper scene, shader or act.
8. At most **3 pinned scenes** on the page, only while scrolling stays smooth; prefer CSS sticky + a scrubbed
   ScrollTrigger. Never animate the pinned element itself — animate its children.
9. One RAF loop (`gsap.ticker`) — WebGL rendering included. No custom `requestAnimationFrame` loops, no
   `scroll` listeners.
10. Selectors scoped to the scene root. No global selectors in scenes.
11. `markers: true` only while developing.
12. Text and buttons readable in their final state within ~1.2 s. The LCP text (hero lead + buttons) is NEVER hidden by
    JS / CSS: stage only the headline (`data-intro` on the `<h1>`), move the rest with transforms only.
13. Images: animate a wrapper, not the `<img>`. Always width / height. Below-the-fold media lazy.
14. After layout changes call `ScrollTrigger.refresh()`.
15. Test with DevTools CPU 4× (`node scripts/qa-fps.mjs <url> 4`). If a section stutters, make it cheaper for EVERYONE
    (fewer frames, smaller frames, a smarter shader) — never a per-device variant.
16. ScrambleText only on Latin text. All other GSAP plugins are allowed; register only what a page uses.
17. 3D never carries content: no text in the canvas, and the page must be complete with the canvas removed.
18. Text over footage or the canvas always sits on a dark DOM scrim (AA on the brightest frame).

## Test checklist (whenever motion or media changed)

- [ ] Chrome, Safari (macOS + iOS), Firefox, Chrome on a mid-range Android.
- [ ] Arabic `/` and English `/en/`.
- [ ] `node scripts/qa-policy.mjs` on the production preview — saveData + CPU 4× + 30 fps cap → tier `full`, the
      canvas draws, every scene, video and Lenis run; only the render scale (`data-ratio`) may drop. Its `*-reduce`
      runs (OS reduce-motion ON) → tier `full`, the canvas draws, no Lenis, no scrub: composed frames.
- [ ] JS disabled → content + first frames / posters visible, no preloader.
- [ ] Resize desktop ↔ mobile → no broken pins; mobile media variants load.
- [ ] Nothing below the fold loads before you scroll near it (`node scripts/qa-weight.mjs`).
- [ ] `?tier=full`, `?tier=css` — `node scripts/qa-shots.mjs out/` shoots both, plus OS reduce-motion ON.
- [ ] No console errors; no long tasks > 50 ms while scrolling.
