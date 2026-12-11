# Motion — Scene Contracts, Patterns & Page Storyboard

Scenes: `src/motion/scenes/<name>.ts`, opted in with `data-scene="<name>"`.

## Scene contracts

### preloader — the boot screen (home only, first visit per session)

Rendered by `BaseLayout` when the page passes `preloader` (+ `boot={{ first, poster }}`: what its bar waits for). The
logo parts (`Logo.astro`: `.logo-ring`, `.logo-cup`, `.logo-surface`, `.logo-steam`, `.logo-spark`, `.logo-light`) and
the name are sampled into pixel blocks that assemble; it leaves with a pixel dissolve and dispatches `site:intro-done`.

### hero · desserts — the act `bean-to-cup` (two hosts)

`[data-scene="hero"]`: scroll progress → `bridge.hero.p` → the act's level (1/8 → photoreal) and the fall into the film.
`[data-scene="desserts"]`: `[data-pick]` buttons → `bridge.desserts.selected`; the act runs the downgrade / upgrade.
Dev only: `?poster=hero-pixel|hero-real|cheesecake|tiramisu` freezes the act for `scripts/shoot-stills.mjs`.

### film · finale — image sequences on a 2D canvas

`[data-scene="film"]` with one `[data-seq="<name>"]` section per chapter (`data-focus` = the subject's x); progress over
the wrapper → `g` (0…chapters), a pixel dissolve at every boundary. `[data-scene="finale"]` = one sequence, dissolving in.

## Patterns worth copying

| Need | Do |
| ---- | -- |
| One 3D world behind the whole page | a sticky host (`position: sticky; height: 100lvh`) + a body pulled over it (`margin-block-start: -100lvh`, reset under `html:not(.js)`); a "thread" scene on the host only measures which `[data-shot]` section the middle of the screen is in and writes `shot = index + progress` to the bridge → one camera pose per section |
| A section that holds several steps | a tall block per step (150–250lvh), its card sticky, held by `opacity`; the outgoing card is gone before the next arrives |
| A list of stops (results, plans, steps) | a rest per item: staircase progress in the bridge (`stop` = 0…n−1, fractions = moving) |
| Two acts on one page | build the second in idle time after the stage boots; share geometry / materials; meet on the same flat colour |
| Media that opens to full screen | `clip-path: inset(18% 22% round 28px)` → `inset(0)`, inner scale 1.15 → 1, text after 60% |
| A drawn moment that plays with scroll | one paused timeline per item, its `progress` set by the section's ScrollTrigger |
| Numbers that count up | once, on enter; the final number is in the HTML (no JS, screen readers) |
| Still for the css tier | render the act (site-media §5), `data-src` below the fold, loaded only when the canvas is not painting |
| LCP with a full-bleed hero | phones get the still full screen behind the text, so the text is the largest paint |

## Page storyboard

`docs/bean-to-cup-treatment.md` — «من الحباية للفنجان — Bean to Cup: Press Start» (also linked from CLAUDE.md).
