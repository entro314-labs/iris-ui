# Arcade

A design system for AI-native products: React components and page blocks on one token set, in light and dark. One repository serves three things from the same sources:

- **Site** (Next.js): a landing page built from Arcade's own blocks, a catalogue with a page per component (live preview, install command, guidelines) and the brand book.
- **shadcn registry** at `/r/<item>.json`, index at `/r/registry.json`.
- **Design-system bundle** (`window.Arcade`) for the design-system project in `design-system/`.

## Layout

| Path | What it is |
|---|---|
| `registry.json` | The catalogue: every item, its files, registry dependencies, group and window.Arcade name. Site, registry and bundle are built from it. |
| `src/registry/` | Components (`components/<slug>/`), page blocks (`blocks/<slug>/`) and `motion-tokens.ts`; CSS modules on the tokens. |
| `src/components/` | Atoms and AI-interface primitives, styled with Tailwind v4 utilities from `src/styles/theme.css`. |
| `src/lib/` | Shared hooks and helpers. |
| `src/styles/` | `foundation.css` (fonts + `tokens.css` + `extras.css`) and `theme.css` (Tailwind theme). `tokens.css` is generated. |
| `src/app/`, `src/site/` | The site: routes, and the site-only pieces (header/footer wiring, landing page, preview runner). |
| `design-system/` | Brand book (`README.md`), `tokens.json`, fonts, and one card per component (`components/<Name>/preview.html` + `README.md`). |
| `scripts/registry/build.mjs` | Builds `public/r/` from `registry.json`. |
| `scripts/bundle/` | Builds the window.Arcade bundle into `dist/bundle/` and copies it into `design-system/components/`. |
| `scripts/tokens/` | `tokens.py` writes `design-system/tokens.json`; `tokens_css.py` turns it into CSS. |
| `docs/card-brief.md` | How to write a component card. |

## Commands

Node ≥ 22.18, pnpm, Python 3 (tokens and bundle only).

```sh
pnpm install
pnpm dev            # site on http://localhost:3000 (run `pnpm registry` once for /r/)
pnpm build          # registry + production site
pnpm typecheck      # TypeScript 7 (tsc); `typescript` is aliased to 6.0 for typescript-eslint
pnpm lint
pnpm tokens         # tokens.py → tokens.json → src/styles/tokens.css
pnpm bundle:libs    # once: React as classic scripts for the bundle
pnpm bundle         # window.Arcade bundle → design-system/components/
npx playwright install chromium   # once, for render checks
pnpm render Name1 Name2           # render-check cards against the bundle (SHOTS=dir for screenshots)
```

## Adding a component

1. Write it in `src/registry/components/<slug>/` (or `src/components/…`), importing shared code through `@/…`.
2. Add an item to `registry.json`: `files`, `registryDependencies` (always `foundation`; `tailwind-theme` for Tailwind-styled pieces; any item whose files it imports), `meta.group` and `meta.export`.
3. Write its card in `design-system/components/<Name>/` following `docs/card-brief.md`.
4. `pnpm registry` fails if a file imports Arcade code that is neither in the item nor in its registry dependencies. `pnpm bundle` regenerates `src/index.tsx`.

## Deploy

Vercel builds with `pnpm build`. Registry URLs inside the JSON come from `REGISTRY_URL`, else `VERCEL_PROJECT_PRODUCTION_URL`, else `http://localhost:3000`; set `REGISTRY_URL` once the site has its own domain.

## Using the registry

```sh
npx shadcn@latest add <site>/r/foundation.json
npx shadcn@latest add <site>/r/split-button.json
```

Or register `"registries": { "@arcade": "<site>/r/{name}.json" }` in `components.json` and run `npx shadcn@latest add @arcade/split-button`. Then import `components/arcade/styles/foundation.css` (and `theme.css` after Tailwind, for the AI-interface pieces) from the global stylesheet. The `/components` page lists the caveats (shadcn's default theme variables, the `@tailwindcss/turbopack` rule and CSS modules).

## License

MIT. See `LICENSE`.
