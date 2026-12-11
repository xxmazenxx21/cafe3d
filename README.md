# Coffee Wizard — café landing page (showcase)

Bilingual (Arabic / English) static site: Astro 7 + GSAP + Lenis + three.js.
A **showcase** for an invented café, «كوفي ويزرد» / Coffee Wizard: «من الحباية للفنجان — Bean to Cup: Press Start»
(storyboard: `docs/bean-to-cup-treatment.md`). Not a real client: all content is final demo content.

- Rules for Claude Code: `CLAUDE.md`
- What is in the repo, how to add a section / scene / 3D act, how to run QA: `docs/starter-notes.md`
- Animation system: `.claude/skills/site-motion/` · media pipeline: `.claude/skills/site-media/`

## Setup

Node.js 22.23.4 or newer (`.nvmrc`), then:

```bash
npm install
npm run dev       # http://localhost:4321  (English: /en/)
npm run check     # must show 0 errors
npm run build     # production files in dist/
npm run preview   # serve dist/ locally
```

Claude Code plugins used by this project (listed in `.claude/settings.json`; run once per machine, in this folder):

```bash
claude plugin marketplace add anthropics/claude-plugins-official
claude plugin marketplace add greensock/gsap-skills
claude plugin install gsap-skills@gsap-skills --scope project
claude plugin install frontend-design@claude-plugins-official --scope project
```

## Still open

- Media sources (`media-src/`, ~280 MB, gitignored) → re-download them from the URLs in `docs/media-credits.md`
- Procedural desserts → real models (`TODO(model)` in `src/motion/stage/models.ts`)
- Domain → `astro.config.mjs` (`site`), `src/lib/site.ts` (`SITE_URL`), `public/robots.txt`
- Form destination → `src/lib/forms.ts` `TODO(endpoint)`
- `vercel.json` sends `noindex` on every page: remove that header at launch
