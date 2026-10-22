# Arcade — design system work bundle

Arcade blends slev12397/beautiful-ui (visual base, main@44a274e) and kuratlielia/arc-library (components + blocks, main@d2db2a9).

## Layout
- `out/project/` — the published design system exactly as saved to the artifact:
  - `README.md` (brand book), `tokens.json`, `design-system.json` (index), `fonts/`
  - `components/bundle.js` (window.Arcade), `bundle.css`, `index.d.ts`, `lib/` (React 19 + ReactDOM as classic scripts)
  - `components/<Name>/preview.html` + `README.md` for 172 components, `LandingGallery`, `LandingProduct`, and `Cover`
- `build/` — the build that produced the bundle:
  - `make.sh` runs everything in order: `arcade-patches.py` (restores pristine arc sources, applies Arcade patches), `gen-entry.mjs` (combined entry + cards.json), `build-js.mjs` (esbuild IIFE), `build-css.py` + `assemble-css.sh` (Tailwind v4 compile of beautiful-ui's stylesheet + arc CSS modules + foundation extras), `build-dts.py` (index.d.ts)
  - `build-libs.mjs` packs React 19 into `dist/lib/`
  - `render.mjs` — headless render check of previews (`node render.mjs Name1 Name2`, env WAIT, THEMES, SHOTS)
  - `shims/` — React global shims, next/image + next/link, lucide stand-ins for the paid icon set
  - `src/` — merged, patched sources (arc `registry/` + `lib/`, beautiful-ui `components/`)
- `tools/` — `tokens.py` (generates tokens.json), `tokens_css.py` (local tokens.css for testing), `color.py` (contrast)
- `BRIEF.md`, `batches/` — the card-writing brief and component batches.

## Rebuild
```
git clone https://github.com/kuratlielia/arc-library src/arc-library
git clone https://github.com/slev12397/beautiful-ui src/beautiful-ui
cd build && npm install && node build-libs.mjs && bash make.sh
```
Then copy `build/dist/bundle.js` (with the `@ds-bundle` header line), `bundle.full.css` → `components/bundle.css`, `index.d.ts` and `lib/*` into `out/project/components/`.
Render checks use Playwright with a local Chromium (`render.mjs` points at /opt/pw-browsers/chromium — change for your machine).
