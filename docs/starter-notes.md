# Starter notes

What the repo holds, how to extend it, how to run QA. Rules: `CLAUDE.md`. Motion API: the **site-motion** skill.

## What is here

| Part | Files |
| ---- | ----- |
| Page shell | `src/layouts/BaseLayout.astro` · `src/components/{Header,Footer,Logo,WhatsAppFloat}.astro` |
| Boot screen | `src/components/Preloader.astro` + `src/motion/scenes/preloader.ts` (`<BaseLayout preloader boot={…}>`) · logo `src/assets/logo/cafe-logo.svg` via `Logo.astro` |
| Facts + content | `src/lib/site.ts` (name, URL, WhatsApp, flags, nav) · `src/data/{menu,branches}.ts` · `src/lib/whatsapp.ts` (`waLink`) · copy in `src/i18n/{ar,en}.json` |
| Forms | `src/lib/forms.ts` (validation, URL prefill, `TODO(endpoint)`) — its messages go into `i18n` with the first form |
| Design tokens | `src/styles/tokens.css` (Coffee Wizard palette) · `src/styles/base.css` · `src/styles/fonts.css` |
| Motion engine | `src/motion/index.ts` (entry, `env`) · `smooth-scroll.ts` (Lenis) · `globals/` (data-* attributes) · `near.ts` · `config.ts` |
| Footage + pixels | `src/motion/film.ts` (image sequences, decode window) · `pixel.ts` (mosaic + Bayer dissolve on a 2D canvas) · `levels.ts` |
| 3D stage | `src/motion/stage/{stage,index,tier,bridge,prepare,retro,models}.ts` · `acts/bean-to-cup.ts` (the one act) · `acts/util.ts` (`token`) |
| The page | `src/views/HomePage.astro` + `src/views/home/*.astro` (storyboard: `docs/bean-to-cup-treatment.md`) · `NotFoundPage.astro` |
| Media scripts | `npm run seq` (`scripts/make-sequence.mjs`: `media-src/<name>.mp4` → `public/media/seq/`) · `scripts/shoot-stills.mjs` (act stills + `og.jpg`) |
| QA | `scripts/qa-*.mjs` |

Floating WhatsApp button: number in `contact.whatsapp`, flag `features.whatsappFloat` (both `src/lib/site.ts`). Every
WhatsApp link is `waLink({ intent, item, size, lang })`: the message is prefilled from `i18n` (`whatsapp.order` / `ask`).

## How the pieces talk

```
scroll ──► scene (src/motion/scenes/x.ts) ──writes numbers──► stage/bridge.ts ──read every frame──► act (stage/acts/x.ts)
           owns DOM + ScrollTrigger                            plain object, no three                 draws on the shared stage
```

A scene never imports three. An act never reads scroll. One renderer and one canvas per page: the canvas moves into the
`.stage-host` that is most visible, and that host gets `.is-drawing` while it paints.

## Add a section

1. Create `src/views/home/MySection.astro` with a `lang` prop; add it to `src/views/HomePage.astro`.
2. Strings: the same keys in `src/i18n/ar.json` and `en.json` (`npm run check` fails if they differ), or `{ ar, en }` in the view.
   Business facts live once: name / phone in `src/lib/site.ts`, prices in `src/data/menu.ts`, hours in `src/data/branches.ts`.
3. Simple motion: data-* attributes only (`data-split`, `data-reveal`, `data-draw="scrub"` …) — table in the site-motion skill.
4. It must read well with JavaScript off, with `?tier=css` and with OS reduced motion on.

## Add a scene

1. `src/motion/scenes/my-scene.ts` exports a default `Scene` (template: site-motion skill → "Writing a new scene"); opt in
   with `<section data-scene="my-scene">`. It becomes a lazy chunk automatically. The globals skip everything inside a
   `[data-scene]`: the scene owns its elements.
2. Hold the screen with CSS `position: sticky` + ONE scrubbed ScrollTrigger, not with a pin.
   Put the tall / sticky layout under `.js:not(.reduce)` or `.is-scrub`, so without JavaScript the section is plain flow.
3. Add `.is-scrub` to the root (QA looks for it). Horizontal values × `env.dir`. No device branches. `env.reduce` (the OS
   asks for reduced motion): return early, leaving the composed state.

## Add an act

1. **Bridge**: export one commented object in `stage/bridge.ts` (`export const mine = { progress: 0 }` — template in the file).
2. **Act**: `stage/acts/mine.ts` exports `createMineAct(host): Promise<Act>` (interface `Act` in `stage/stage.ts`); shaders in
   `stage/shaders/mine.glsl.ts`. Colours through `token('--color-…', host)`. Solid 3D → own render target (depth, MSAA) in
   `prerender`, `scene` = one full-screen finish pass (the retro look: `RetroLayer` + `finishPass()` in `stage/retro.ts`).

   ```ts
   export async function createMineAct(host: HTMLElement): Promise<Act> {
     const world = new Scene(), camera = new PerspectiveCamera(45, 1, 0.1, 100);
     const target = new WebGLRenderTarget(2, 2, { samples: 4 });    // depth on by default
     const finish = /* full-screen quad that samples target.texture */;
     let ready = false;
     return {
       host, scene: finish.scene, camera: finish.camera,
       async prepare(renderer) { await prepareWorld(renderer, { world, camera, target, textures: [] }); ready = true; },
       ready: () => ready,
       update(time, ms) { /* read the bridge, ease, move things */ },
       prerender(renderer) { const before = renderer.getRenderTarget(); renderer.setRenderTarget(target); renderer.render(world, camera); renderer.setRenderTarget(before); },
       resize(width, height) { camera.aspect = host.clientWidth / host.clientHeight; camera.updateProjectionMatrix(); target.setSize(width, height); },
       dispose() { /* geometries, materials, textures, target */ },
     };
   }
   ```

3. **Prepare**: call `prepareWorld(renderer, { world, camera, target, textures })` in `prepare`. It uploads the textures
   (`initTexture`), compiles with the target bound and draws once into a 1×1 target; `ready()` returns true only after it.
4. **Register** from the scene; below the fold do it when the section is near:

   ```ts
   ScrollTrigger.create({
     trigger: root, start: 'top 250%', once: true,
     onEnter: () => addAct(env, async () => (await import('../stage/acts/mine')).createMineAct(host)),
   });
   ```

5. **Host**: `<div class="stage-host" aria-hidden="true">` in the view, plus a DOM version (a still, poster or CSS) that hides
   on `.stage-host.is-drawing`. No text in the canvas; text sits on a dark scrim (`.panel`).

### Stills of an act

The css tier, no-JS and the LCP poster use renders of the act itself: `npm run dev`, then
`node scripts/shoot-stills.mjs` (dev-only `?poster=` switch → `public/media/img/`). Re-shoot after every visible change.

### Image sequences

Put the clip in `media-src/<name>.mp4` (gitignored; sources in `docs/media-credits.md`), add its defaults (trim, focus) to
`scripts/make-sequence.mjs` or a `media-src/<name>.json`, run `npm run seq`. It re-runs cleanly when a clip is replaced
and lowers quality, then size, until each set fits its budget (desktop ≤ 3 MB, phone ≤ 1.2 MB).

## Run QA

Needs a Chromium browser with a GPU. No Google Chrome installed: set `QA_CHROME` to any Chromium, e.g.
`export QA_CHROME=$(ls ~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome | tail -1)` (`npx playwright install chromium`).

```bash
npm run check && npm run build

# dev server (the ?tier= switch exists only in dev)
npm run dev
node scripts/qa-shots.mjs /tmp/qa-out     # AR/EN · desktop/phone/360 · WebGL + css tier · OS reduce-motion · no JS · intro

# production preview
npm run preview -- --port 4322
node scripts/qa-policy.mjs                # saveData + CPU 4× + 30 fps cap → full experience; *-reduce runs → static composed frames
node scripts/qa-weight.mjs                # bytes: initial / after interaction / after scrolling
node scripts/qa-fps.mjs http://localhost:4322/ 4
```

Write screenshots outside the repo (or delete them after): `out/` is not gitignored.
