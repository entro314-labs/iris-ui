# LandingGallery

A component-gallery landing page in beautiful-ui's site layout: a sticky left rail with the wordmark, headline and numbered nav, and a scrolling column of numbered sections, each framing one live component.

## When to use
- Showcase pages for a component set, an agent's capabilities or a feature tour, where every section is a working demo.
- Not for a marketing home page with a hero and pricing — start from `LandingProduct`.

## Anatomy
- **Page ground**: `.arcade-stripes` on `body` (1px diagonal `stripe` over `stripe-bg`); the page column is a 960px `page` sheet with a `line` hairline (`box-shadow: 0 0 0 1px var(--line)`).
- **Rail (288px)**: wordmark in `display` at 22px/600, headline in the `title` style, a dashed `line` rule, nav rows in `label` (13px/500) with mono numbers in `ink-3`, hover fill `hover`, radius 7px.
- **Section**: 40px × 32px padding, dashed bottom rule. Header row: mono number (11px, `ink-3`), title (13px/600 `ink`), caption (12.5px `ink-3`). Demo surface: `canvas`, `radius-window`, `shadow-hairline`, 12px padding, content centered at max 480px (600px for charts).
- **Email capture**: `title`-scale heading at 19px, 13px `ink-2` body, a field on `inset` with `shadow-inset-field` and an `ink` button.
- **Footer**: one row of 12px `ink-3` links.

## Composition rules
- One component per section, its own data, sentence-case captions under 70 characters.
- Number sections `01`, `02`… in the same order as the rail nav.
- Keep the stripes outside the 960px sheet only; never behind content.

Source: beautiful-ui `app/page.tsx` + `components/site/Grid.tsx`, `EmailCapture.tsx` (layout rebuilt with Arcade tokens; this is a showcase page, not a bundle export).
