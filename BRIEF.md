# Arcade design system — component card brief

Arcade is a new design system that blends two MIT React libraries:
- **beautiful-ui** (slev12397/beautiful-ui) — the VISUAL BASE: cool blue-tinted neutrals, one blue accent, hairline borders, layered smooth shadows, tight radii (chip 6 · control 8 · card 10 · window 14 · pill), Inter for UI, JetBrains Mono for code. AI-interface primitives.
- **arc-library** (kuratlielia/arc-library) — 116 components + blocks with motion. Its semantic CSS variables (`--foreground`, `--surface-muted`, `--border`, `--accent`, `--radius-control`…) are aliased onto beautiful-ui's values, so arc components render in beautiful's look. Geist is used for display headings.

Everything is already BUILT. Your job: write a live preview and a guidelines README for each component in your batch.

## Where things are (absolute paths)
- SCRATCH = /tmp/claude-0/-home-claude/4d7cf624-5912-567a-b2cb-e03a74b22fda/scratchpad
- Output folder per component: `SCRATCH/out/project/components/<Name>/preview.html` and `README.md`. Write ONLY there, only for components in your batch.
- Bundle: every component is on `window.Arcade` (`Arcade.<Name>`, plus sub-parts like `Arcade.TabsTrigger`). Name collisions were resolved by prefixing arc's copy: `ArcButton`, `ArcSwitch`, `ArcSegmentedControl`, `ArcCodeBlock`, `ArcChatComposer` (beautiful's keep the plain names).
- Sources (read these for props/behaviour):
  - arc components: `SCRATCH/build/src/registry/components/<slug>/<slug>.tsx` (+ `.module.css`); arc blocks: `SCRATCH/build/src/registry/blocks/<slug>/`
  - beautiful atoms: `SCRATCH/build/src/components/atoms/<Name>.tsx`; primitives: `SCRATCH/build/src/components/primitives/<Name>.tsx` (default export; default props ARE the demo data, so `h(Arcade.X)` with no props renders a full demo). beautiful's gallery catalog: `SCRATCH/src/beautiful-ui/lib/meta.ts` (titles, captions, variants).
  - Types: `SCRATCH/build/dist/index.d.ts` — each card has an `export interface <Name>Props` (or type). Use it for README prop tables.
  - Your batch list: `SCRATCH/batches/<letter>.json` (name, slug, group, origin, dir, title, description, exports, demo = the `XBlock` demo wrapper name for blocks).
- arc docs with verbatim usage examples + props tables: WebFetch `https://uiarc.dev/components/<slug>/markdown` (blocks may live at `https://uiarc.dev/blocks/<slug>/markdown`; if a URL fails, rely on the source). Ask it to "return the usage/example code blocks and the props tables verbatim".

## Preview contract (preview.html)
Line 1 is EXACTLY the marker, then a small complete HTML document:
```html
<!-- @dsCard group="<group from batch json>" height=<N> -->
<!doctype html>
<html>
<head><meta charset="utf-8"><title><Name> — preview</title>
<style>
  body { margin: 0; }
  .ax-stage { padding: 24px; display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-start; }
</style>
</head>
<body>
<div id="root" class="ax-stage"></div>
<script>
  var A = window.Arcade, h = React.createElement, useState = React.useState;
  function Demo() { /* stateful demos are fine: controlled value + setter */ }
  ReactDOM.createRoot(document.getElementById('root')).render(h(Demo));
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
- Copy: realistic, short product copy in sentence case (a SaaS/AI product context works well). No lorem ipsum, no emoji, no exclamation marks.
- Images: none from the web. Avatars → omit `src` so initials show. If a component truly needs a picture (image compare, carousel, blog cards), use an inline `data:image/svg+xml,…` of simple flat shapes in muted neutral/blue-grey tones (not gradients, no faces, no logos).
- Brands: never show real company logos or the "Arc" mark. Where a block takes a logo/brand prop, pass a text wordmark "Arcade" (e.g. `h('span',{style:{font:'600 15px var(--font-display)',letterSpacing:'-0.02em'}},'Arcade')`). For logo strips use fictional text names (Northwind, Halden, Quill, Brightline, Fernway, Ostra…). If a block hard-codes a third-party logo or the Arc mark with no prop to override, note it in the README "Notes" and in your final report; prefer rendering the bare component with explicit props over the `XBlock` demo wrapper if that avoids it.
- Height: the marker height must fit the rendered content in both themes (measure via the harness; the harness prints `content=` vs `marker=`). Use `width=1200` in the marker for full-width blocks/landing sections (layout px, scaled to fit). Other cards: no width.
- Must look right in BOTH themes — check both screenshots.

## Check every card
```
cd SCRATCH/build && SHOTS=SCRATCH/shots/<letter> node render.mjs Name1 Name2 …
```
(WAIT=2500 for slow animations.) It prints FAIL for page errors/blank renders and warn when content is taller than the marker. Then LOOK at `SCRATCH/shots/<letter>/<Name>-light.png` and `-dark.png` with the Read tool and fix what looks wrong (clipped, overlapping, empty chart, broken image, unreadable text). A preview that throws is not done.

## README.md (guidelines) per component
```md
# <Name>

<One-sentence summary — this first sentence becomes the catalogue summary.>

## When to use
- …(2–4 bullets; and when NOT to, naming the alternative Arcade component)

## Usage
```js
const { <Name> } = window.Arcade;
// short realistic example in createElement or JSX form
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
(the important props — from the docs/types; say what the consumer provides: data shape, children, container)

## Notes
- Accessibility (keyboard, labels), motion (reduced-motion), theming tokens it reads, gotchas.

Source: arc-library `registry/components/<slug>` · or · beautiful-ui `components/primitives/<Name>.tsx`
```
Keep READMEs factual — from the source/docs, never invented props.

## Don'ts
- Don't edit anything outside your components' folders (not the bundle, tokens, sources, other batches). If a component is broken in the bundle (throws on render, unstyled, needs a provider), write the best preview you can and REPORT it precisely (component, error, suspected cause) in your final message.
- Don't publish anything.

## Final message
A short report: cards written, any FAILs left with error text, any bundle-level problems, any hard-coded brand/logo issues.
