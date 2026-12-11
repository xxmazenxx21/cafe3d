# Media credits

One row per media file we ship. Raw downloads stay in `media-inbox/` and `media-src/` (not in git).
Rules and recipes: `.claude/skills/site-media/SKILL.md`.

## Footage → image sequences (`public/media/seq/<name>/{d,m}/*.webp` + `manifest.json`)

| File | Source URL | Author | License | Downloaded | What we changed |
| ---- | ---------- | ------ | ------- | ---------- | --------------- |
| public/media/seq/grind/ | https://mixkit.co/free-stock-video/coffee-beans-falling-into-a-coffee-pot-4985/ | Rubén Velasco (@rubenvelasco) | Mixkit Stock Video Free License | 2026-12-11 | first 56 % only; 72 / 36 frames (`npm run seq`), phone set cropped to portrait; no grade |
| public/media/seq/espresso/ | https://mixkit.co/free-stock-video/coffee-maker-serving-an-espresso-3571/ | Edgar Fernández (@edgarfernandez) | Mixkit Stock Video Free License | 2026-12-11 | 72 / 36 frames, phone set cropped to portrait; no grade |
| public/media/seq/milk/ | https://mixkit.co/free-stock-video/latte-art-810/ | Frank Landgrave (@franklandgrave) | Mixkit Stock Video Free License | 2026-12-11 | 72 / 36 frames, phone set cropped to portrait; no grade |
| public/media/seq/cold/ | https://mixkit.co/free-stock-video/a-barista-preparing-coffee-with-milk-and-ice-796/ | Frank Landgrave (@franklandgrave) | Mixkit Stock Video Free License | 2026-12-11 | 72 / 36 frames, phone set cropped to portrait; no grade |
| public/media/seq/steam/ | https://mixkit.co/free-stock-video/demonstration-video-of-a-steaming-cup-of-coffee-43935/ | Mixkit (@mixkit) | Mixkit Stock Video Free License | 2026-12-11 | 72 / 36 frames, phone set cropped to portrait; no grade |

**Getting the raw clips back** (`media-src/` ≈ 280 MB is gitignored): download the 1080p file of each clip above into
`media-src/<name>.mp4` (`https://assets.mixkit.co/videos/<id>/<id>-1080.mp4`, `<id>` = the number at the end of the
page URL; names grind · espresso · milk · cold · steam), then `npm run seq`.

## Photos — the space (`src/assets/media/`, Astro outputs responsive WebP)

| File | Source URL | Author | License | Downloaded | What we changed |
| ---- | ---------- | ------ | ------- | ---------- | --------------- |
| src/assets/media/space-window.jpg | https://www.pexels.com/photo/cozy-empty-cafe-with-wooden-tables-and-chairs-39894914/ | Denis Coppeland | Pexels License | 2026-12-11 | resized, recompressed |
| src/assets/media/space-lamps.jpg | https://www.pexels.com/photo/brown-wooden-table-with-chairs-9073781/ | SpotwizardLee | Pexels License | 2026-12-11 | resized, recompressed |
| src/assets/media/space-evening.jpg | https://www.pexels.com/photo/tables-and-chairs-in-the-cafeteria-15040062/ | Zechen Li | Pexels License | 2026-12-11 | resized, recompressed |
| src/assets/media/space-corner.jpg | https://www.pexels.com/photo/empty-tables-in-city-diner-6223009/ | Antonius Ferret | Pexels License | 2026-12-11 | resized, recompressed |
| src/assets/media/space-bar.jpg | https://www.pexels.com/photo/cozy-indoor-coffee-shop-with-espresso-machine-40231654/ | Erick Ortega | Pexels License | 2026-12-11 | cropped to 960 × 1333 from the left (leaves out a sign and syrup labels), recompressed |

## Our own renders and artwork

| File | Source | Author | License | Made | What it is |
| ---- | ------ | ------ | ------- | ---- | ---------- |
| public/media/img/hero-pixel.png · hero-pixel-m.png | `scripts/shoot-stills.mjs` (act bean-to-cup) | this project | own work | 2026-12-11 | the hero's first frame at 1/8: LCP poster, no-JS picture |
| public/media/img/hero-real.webp · hero-real-m.webp | `scripts/shoot-stills.mjs` | this project | own work | 2026-12-11 | the photoreal bean: css tier |
| public/media/img/dessert-cheesecake.webp · dessert-tiramisu.webp | `scripts/shoot-stills.mjs` | this project | own work | 2026-12-11 | the procedural desserts: css tier, no JS |
| public/og.jpg | `scripts/shoot-stills.mjs` | this project | own work | 2026-12-11 | 1200 × 630 share image (logo + name) |
| src/assets/logo/cafe-logo.svg · public/favicon.svg | supplied for the project | Coffee Wizard (showcase) | supplied | 2026-12-11 | favicon: the same logo on a cream disc, metadata stripped |

Fonts: Readex Pro and Press Start 2P (SIL Open Font License), via @fontsource.
