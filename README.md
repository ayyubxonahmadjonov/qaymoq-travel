# QAYMOQ travel — landing site

Static landing page for QAYMOQ travel (hiking trips from Tashkent), with a tiny
Git-based admin panel. Hosted for free on GitHub Pages.

- Site: https://ayyubxonahmadjonov.github.io/qaymoq-travel/
- Admin: https://ayyubxonahmadjonov.github.io/qaymoq-travel/admin/ (guide: [ADMIN_QOLLANMA.md](ADMIN_QOLLANMA.md))

## Stack
Vite + vanilla TypeScript, GSAP (ScrollTrigger, SplitText, DrawSVG), Lenis smooth scroll,
a hand-written WebGL topographic terrain for the hero (no three.js), self-hosted fonts
(Montserrat, Inter Tight). No backend.

## Content
| File | What |
|---|---|
| `public/data/tours.json` | Tours (`{ updatedAt, tours: [...] }`), fetched at runtime with cache-busting |
| `public/data/reviews.json` | Customer reviews (`{ updatedAt, reviews: [...] }`); empty list shows an Instagram link instead |
| `public/uploads/` | Photos uploaded from the admin (WebP, max 1600px) |

The admin commits straight to `main` via the GitHub REST API (Git Data API: one commit per
save, images + JSON together, retried on top of the new head if the branch moved).
The token is a fine-grained PAT (this repo only, Contents read/write) stored in the
browser's localStorage — nothing secret is in the repo.

Tours whose `endDate`/`date` is before today (Tashkent time) leave "Yaqin turlar" automatically
and appear in the "O'tgan turlar" archive. `status: "archived"` hides a tour early.

## Develop
```bash
npm install
npm run dev        # http://localhost:5173/qaymoq-travel/
npm run build      # -> dist/
npm run typecheck
```

Static texts are Uzbek in `index.html`; Russian versions live in `src/lib/i18n.ts`
(`RU_STATIC`, keyed by `data-i18n`). Contacts and repo settings: `src/lib/config.ts`.
Destinations list: `src/lib/places.ts`. The topographic SVGs in `public/art/` are generated
by `node scripts/gen-contours.mjs`.

## Deploy
Every push to `main` runs `.github/workflows/deploy.yml` (build → upload-pages-artifact →
deploy-pages). The base path comes from `actions/configure-pages`, so moving to a custom
domain only needs the domain set in repo Settings → Pages (and updating the absolute URLs
in `index.html` meta tags, `public/robots.txt`, `public/sitemap.xml`).
