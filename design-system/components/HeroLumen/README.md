# HeroLumen

A designed full-screen centered hero for a fictional revenue analytics product, "Lumen": a headline over a drifting mesh, with a live dashboard window rising from the bottom edge.

## When to use
- As a reference for a SaaS landing page that leads with the product screen, or as a starting point to fork.
- When the product UI is the proof and should be real markup (charts, a working range control) rather than a screenshot.
- Not with your own copy as-is: headline, description and dashboard are authored in the block. For your own content use `HeroSection` with `title`, or compose `HeroMesh` behind your own markup.

## Usage
```js
const { HeroLumen } = window.Arcade;

h(HeroLumen, {
  primaryAction: { label: 'Start free trial', href: '/signup' },
  secondaryAction: { label: 'Book a demo', doneLabel: 'Demo requested' },
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `primaryAction` | `HeroAction` | Start free trial | `{ label, href?, onClick?, external?, doneLabel? }`. |
| `secondaryAction` | `HeroAction` | Book a demo | Same shape. |
| `animateIn` | `boolean` | `true` | Plays the entrance (copy rises, the window settles from a tilt) once on mount. |
| `className` | `string` | none | Extra class on the section. |

## Notes
- Fills one full screen (min-height 100svh). The dashboard is drawn at 1200 px (or 600 px when narrow) and scaled to fit; it runs off the bottom of the screen into a fade.
- The dashboard is built from Arc `LineChart`, `Sparkline`, `SegmentedControl` and `Avatar`; its 30D / 90D / 12M range control changes every number and chart.
- Hard-coded content with no prop to override: the product "Lumen", copy naming Stripe and HubSpot (text only), a URL bar reading `app.lumen.so`, an "Acme Cloud" workspace, and a "top movers" list of fictional companies (Northwind, Halden, Quill, Fernway, Ostra, Brightline) shown with letter monograms. The signed-in user's avatar points at a sample portrait under `/media/people/`, which is not shipped with Arcade; it falls back to initials.
- Mesh colours are authored per theme in the block's CSS. Under reduced motion the mesh holds still and only opacity fades.

Source: arc-library `registry/blocks/hero-section` (hero-lumen.tsx)
