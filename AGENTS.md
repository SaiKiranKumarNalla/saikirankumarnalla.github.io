# Working on this portfolio

This folder, `~/Downloads/sainalla-portfolio-v2`, is the only copy of the site. Do not create or edit other copies, such as `sainalla-portfolio-v2-3d` or anything in `~/Documents`.

- Branch: `main`. Pushing `main` deploys to https://saikirankumarnalla.github.io/ through GitHub Actions (`npm ci && npm run build`, which publishes `dist/`).
- Run locally: `npx vite` for the dev server, or `npx vite build` to build.
- Pages:
  - Home (3D village): `index.html` and `src/world/`. The page is a scroll walk (`walk.js`, `walk.css`, texts in `content/home.json`): each stop is one building with one glass pane, and scrolling moves the camera. `Explore the village` switches to free look. `gate.js` is the scanner ring that leads to VeriTomiX.
  - Section pages: `sections/<name>.html` with `src/page3d/<name>.js`. Content lives in `content/*.json`.
  - VeriTomiX product site: `veritomix/{index,product,science,developers}.html` with `src/veritomix/` (own header, footer, fonts and colours). The front page and Science share `src/page3d/veritomix.js` (scroll-driven 3D). Software screens are in `content/veritomix.json` (`screens`) and `public/media/veritomix/app/`, and are shown in liquid glass windows and popups (`src/veritomix/liquid.js`). Use real screens of the platform: no screenshots of synthetic example cases and no product video. Link it as `/veritomix/`; `sections/veritomix.html` only redirects old links.
- Projects: `content/repos.json`, newest first. `main: true` gives a full-width sheet, `archive: true` puts it in the Earlier work list, the rest are tiles. `latest` and `updated` say what is new; `state` is `active` or `done`. Covers are small animated canvases in `src/page3d/covers.js`; counts drawn there must match the data.
- Section heroes sit on pictures of the village (`public/media/village/<page>-<dark|light>[-xmas].webp`, set by `src/page3d/scene-bg.js`).
- Christmas theme: `src/festive/` and `src/world/christmas.js`. It turns on by itself from 1 December to 6 January, has its own button in the menu during that time, and works on top of light and dark. `?xmas=1` and `?xmas=0` force it.
- Link section pages as `/sections/<name>.html`.
- Media goes in `public/media/`. Use WebP for images and MP4 for video, keep files small, and don't keep duplicate copies.

Style rules from the owner:
- Professional 3D, not gamey.
- No emoji in the UI.
- English names first; Japanese only as an accent.
- Section pages use the layout kit (`src/page3d/layout.js` + `layout.css`; the API is documented at the top of `layout.js`), not a column of cards beside one fixed 3D canvas. Build each page from varied, page-wide blocks: full-bleed hero, alternating text/3D splits, wide 3D bands with an overlay caption, card grids, step/pipeline bands, timelines, stat strips, bar charts, figure galleries with the lightbox, tabs, accordions, callouts and a closing CTA band. Don't repeat the same block down the whole page.
- 3D lives in stages inside the layout. Split a page's scene into the parts each stage needs; only visible stages are drawn. The 3D never sits behind body text: overlay captions sit on a readable panel, and the hero copy sits on a scrim with the subject framed away from it.
- Every page works in both themes (`data-theme` on `<html>`) and on phones (~390px, everything stacks, no sideways scroll).
- Pages still on the old engine (`src/page3d/engine.js` + `page3d.css`: text cards on the left, one 3D canvas on the right) are being converted to the kit; don't start new pages on the engine. VeriTomiX is a separate product site, not a section: see below.
- Don't duplicate content across pages.
- Keep styles in the page's CSS file, not inline.
