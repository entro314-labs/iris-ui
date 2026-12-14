# Iris UI

A design system for AI-native products: React components and page blocks on one token set, in light and dark, styled with Tailwind v4. One repository serves three things from the same sources:

- **Site** ([irisui.dev](https://irisui.dev), Next.js): a landing page built from Iris UI's own blocks, a catalogue with a page per component (live preview, install command, guidelines) and the brand book.
- **shadcn registry** at `/r/<item>.json`, index at `/r/registry.json`.
- **Design-system bundle** (`window.Iris`) for the design-system project in `design-system/`.

## Layout

| Path                         | What it is                                                                                                                                                                                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `registry.json`              | The catalogue: every item, its folder or files, group and `window.Iris` name. Site, registry and bundle are built from it.                                                                                                                                         |
| `src/registry/`              | Components (`components/<slug>/`) and page blocks (`blocks/<slug>/`). Each folder is one registry item.                                                                                                                                                            |
| `src/lib/`                   | Shared helpers: `cn`, motion tokens, the link/image provider, demo media, hooks. Each file is its own registry item.                                                                                                                                               |
| `src/styles/`                | `foundation.css` imports the fonts, `tokens.css` (generated), `extras.css` (motion variables, focus rules), `theme.css` (the Tailwind theme every utility comes from) and `animations.css` (component keyframes). `strict.css` removes Tailwind's default palette. |
| `src/app/`, `src/site/`      | The site: routes, and the site-only pieces (header and footer wiring, landing page, preview runner).                                                                                                                                                               |
| `design-system/`             | Brand book (`README.md`), `tokens.json`, fonts, and one card per component (`components/<Name>/preview.html` + `README.md`).                                                                                                                                       |
| `scripts/registry/build.mjs` | Builds `public/r/` from `registry.json`.                                                                                                                                                                                                                           |
| `scripts/visual/`            | Screenshots every card in both themes and compares it with a baseline.                                                                                                                                                                                             |
| `scripts/bundle/`            | Builds the `window.Iris` bundle into `dist/bundle/` and copies it into `design-system/components/`.                                                                                                                                                                |
| `scripts/icons/`             | `render.mjs` turns the mark (`src/app/icon.svg`) into `src/app/apple-icon.png` and `src/app/favicon.ico`; run it after changing the mark.                                                                                                                          |
| `scripts/tokens/`            | `tokens.py` writes `design-system/tokens.json`; `tokens_css.py` turns it into CSS.                                                                                                                                                                                 |
| `docs/`                      | `card-brief.md` (how to write a card), `demo-world.md` (the products and people demos draw from), `component-ideas.md` (candidates for new components).                                                                                                            |

## Commands

The manifest requires Node ≥ 24.23 and pins pnpm 12.26.0. Token generation uses Python 3. The classic bundle also uses Bash, grep, cat, cp and wc.

```sh
pnpm install
pnpm dev                 # site on http://localhost:3000 (run `pnpm registry` once for /r/)
pnpm build               # registry + production site
pnpm typecheck           # TypeScript 7
pnpm lint                # oxlint, type-aware
pnpm format              # oxfmt
pnpm tokens              # tokens.py → tokens.json → src/styles/tokens.css
pnpm exec playwright install chromium --only-shell  # once for tests and visual checks
pnpm test                # local component contracts and registry generation
pnpm check               # formatting, lint, types, production build, tests and classic bundle
pnpm visual:baseline Name …       # with the site running: screenshot cards as the reference
pnpm visual:check Name …          # compare against it (VISUAL_URL, default http://127.0.0.1:3000)
pnpm bundle:libs         # once: React as classic scripts for the bundle
pnpm bundle              # window.Iris bundle → design-system/components/
```

## Adding a component

1. Write it in `src/registry/components/<slug>/`, styled with the theme's utilities (`bg-surface`, `text-ink-2`, `rounded-control`, `shadow-card`, `duration-fast`…) and importing shared code through `@/…`.
2. Add an item to `registry.json` with its `dir`, `registryDependencies: ["foundation"]`, `meta.group` and `meta.export`. Dependencies on other items and npm packages are derived from the imports; `pnpm registry` fails on an import that no item owns.
3. Write its card in `design-system/components/<Name>/` following `docs/card-brief.md`, with demo content from `docs/demo-world.md`.
4. Take a baseline with `pnpm visual:baseline <Name>` once it looks right, so later changes can be checked against it.
5. Mark it `"status": "new"` in its `meta` so the site shows a New badge, the catalogue's What's new and the landing page's Just added list it. When you change an existing item for its users, mark it `"status": "updated"` with `"changes"`: one sentence on what changed. Remove both when you cut a release.

## Deploy

Vercel (project `iris-ui`) builds with `pnpm build` on every push to `main`. The domains `irisui.dev` and `www.irisui.dev` (redirects to the apex) point at Vercel through Cloudflare DNS. Registry URLs inside the JSON come from `REGISTRY_URL` (set to `https://irisui.dev` on Vercel), else `VERCEL_PROJECT_PRODUCTION_URL`, else `http://localhost:3000`.

## Using the registry

```sh
npx shadcn@latest add https://irisui.dev/r/foundation.json
npx shadcn@latest add https://irisui.dev/r/split-button.json
```

Or register `"registries": { "@iris": "https://irisui.dev/r/{name}.json" }` in `components.json` and run `npx shadcn@latest add @iris/split-button`. With the components alias pointing to `src/components`, import the foundation once in `src/app/globals.css` after Tailwind v4.

```css
@import 'tailwindcss';
@import '../components/iris/styles/foundation.css';
```

Components render a plain `<a>` for every link you give them. To use your router's link instead (and `next/image` in the components that take an image component), wrap the app once. The provider installs with any component that needs it:

```tsx
import Image from 'next/image'
import Link from 'next/link'

import { IrisProvider } from '@/components/iris/lib/provider'

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <IrisProvider link={Link} image={Image}>
      {children}
    </IrisProvider>
  )
}
```

## License

MIT. See `LICENSE`.
