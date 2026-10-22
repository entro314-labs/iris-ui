# Iris UI design system — component card brief

How to write a design-system card (`design-system/components/<Name>/preview.html` + `README.md`) for a component. The same preview runs on the site at `/preview/<Name>` and on each component page. Paths are relative to the repository root.

Iris UI's look: cool blue-tinted neutrals, one blue accent, hairline borders, layered smooth shadows, tight radii (chip 6 · control 8 · card 10 · window 14 · full), Inter for UI, Geist for display headings, JetBrains Mono for code. Components are styled with Tailwind v4 utilities on the theme in `src/styles/theme.css`; the brand book is `design-system/README.md`.

Each component has a live preview and a guidelines README. New components need both.

## Where things are

- Output folder per component: `design-system/components/<Name>/preview.html` and `README.md`.
- Bundle: every component is on `window.Iris` (`Iris.<Name>`, plus sub-parts like `Iris.TabsTrigger`).
- Sources (read these for props/behaviour): components in `src/registry/components/<slug>/`, page blocks in `src/registry/blocks/<slug>/`. Many components' default props are complete demo data, so `h(Iris.X)` with no props renders a full demo.
  - Types: `design-system/components/index.d.ts` (after `pnpm bundle`) — each card has an `export interface <Name>Props` (or type). Use it for README prop tables.
  - The catalogue: `registry.json` (title, description, `meta.group`, `meta.export` = the card name).
- Demo content: `docs/demo-world.md` (our products, their nouns and sample records, the cast of people and team names).

## Preview contract (preview.html)

Line 1 is EXACTLY the marker, then a small complete HTML document:

```html
<!-- @dsCard group="<group from batch json>" height=<N> -->
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title><Name> — preview</title>
    <style>
      body {
        margin: 0;
      }
      .ax-stage {
        padding: 24px;
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        align-items: flex-start;
      }
    </style>
  </head>
  <body>
    <div id="root" class="ax-stage"></div>
    <script>
      var A = window.Iris,
        h = React.createElement,
        useState = React.useState;
      function Demo() {
        /* stateful demos are fine: controlled value + setter */
      }
      ReactDOM.createRoot(document.getElementById("root")).render(h(Demo));
    </script>
  </body>
</html>
```

Rules:

- The frame preloads tokens.css, fonts, bundle.css, React 19 + ReactDOM (with createRoot), and bundle.js, and sets `data-theme` on `<html>` (light/dark). Do NOT add `<script src>` / `<link>` to these, no iframes, no network fetches, no external images.
- Plain classic JS only (no JSX, no modules, no import). `React.createElement` via `h`. Hooks are fine inside function components.
- Your own layout styles: an inline `<style>` with classes prefixed `ax-`, values from tokens only — `var(--ink)`, `var(--ink-2)`, `var(--surface)`, `var(--line)`, `var(--radius-card)`, `var(--space-4)`, `var(--font-body)` etc. No raw hex colours. Do not use Tailwind classes. Small labels above variants: `.ax-label { font: 500 11.5px/1.4 var(--font-body); color: var(--ink-2); }`.
- Show the default plus a few TELLING variants/states (sizes, tones, disabled, loading, selected…). One component per card. Keep it composed and calm — not a wall of every permutation.
- Overlays (dialog, drawer, popover, menu, tooltip, hover card, command palette, sheet): render them OPEN by default when the API allows (`defaultOpen`, `open`), with a trigger visible, and make the height fit the open layer. If it portals to body, that's fine.
- Copy: realistic, short product copy in sentence case, taken from `docs/demo-world.md` (our products). No lorem ipsum, no emoji, no exclamation marks.
- Images: none from the web. Avatars → omit `src` so initials show. If a component truly needs a picture (image compare, carousel, blog cards), use an inline `data:image/svg+xml,…` of simple flat shapes in muted neutral/blue-grey tones (not gradients, no faces, no logos).
- Brands: never show third-party logos. Where a block takes a logo/brand prop, pass a text wordmark (e.g. `h('span',{style:{font:'600 15px var(--font-display)',letterSpacing:'-0.02em'}},'Iris UI')`). Logo strips use our product names as text wordmarks.
- Height: the marker height must fit the rendered content in both themes (measure via the harness; the harness prints `content=` vs `marker=`). Use `width=1200` in the marker for full-width blocks/landing sections (layout px, scaled to fit). Other cards: no width.
- Must look right in BOTH themes — check both screenshots.

## Check every card

With the site running (`pnpm dev`), `VISUAL_URL=http://localhost:3000 pnpm visual:check Name1 Name2 …` screenshots each card in both themes into `dist/visual/current/` and compares it with `dist/visual/baseline/` (take one first with `pnpm visual:baseline Name1 …`). It prints FAIL for page errors, blank renders and differences. LOOK at `dist/visual/current/<Name>-light.png` and `-dark.png` with the Read tool and fix what looks wrong (clipped, overlapping, empty chart, broken image, unreadable text). A preview that throws is not done. `pnpm bundle && pnpm render Name …` checks the same card against the window.Iris bundle.

## README.md (guidelines) per component

````md
# <Name>

<One-sentence summary — this first sentence becomes the catalogue summary.>

## When to use

- …(2–4 bullets; and when NOT to, naming the alternative Iris UI component)

## Usage

```js
const { <Name> } = window.Iris;
// short realistic example in createElement or JSX form
```
````

## Props

| Prop                                                                                                         | Type | Default | Description |
| ------------------------------------------------------------------------------------------------------------ | ---- | ------- | ----------- |
| (the important props — from the docs/types; say what the consumer provides: data shape, children, container) |

## Notes

- Accessibility (keyboard, labels), motion (reduced-motion), theming tokens it reads, gotchas.

```
Keep READMEs factual — from the source/docs, never invented props.

## Don'ts
- If a component is broken (throws on render, unstyled, needs a provider), fix the component in `src/` rather than working around it in the preview.
```
