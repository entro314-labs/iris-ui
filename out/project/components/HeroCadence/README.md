# HeroCadence

A designed full-screen minimal hero for a fictional planning app, "Cadence": very large type over a slowly drifting, grainy mesh gradient, with actions to the right and a customer strip along the bottom edge.

## When to use
- As a reference for an editorial, type-led landing page, or as a starting point to fork.
- When there is no product screenshot to show and the mesh and type carry the mood.
- Not with your own copy as-is: headline, description, fine print and customers are authored in the block. For your own content use `HeroSection` with `variant: "minimal"` and `title`, or put your own markup over `HeroMesh`.

## Usage
```js
const { HeroCadence } = window.Arcade;

h(HeroCadence, {
  primaryAction: { label: 'Download for Mac', href: '/download' },
  secondaryAction: { label: 'Try it on the web', href: '/app' },
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `primaryAction` | `HeroAction` | Download for Mac | `{ label, href?, onClick?, external?, doneLabel? }`. |
| `secondaryAction` | `HeroAction` | Try it on the web | Same shape. |
| `animateIn` | `boolean` | `true` | Plays the staggered entrance once on mount. |
| `className` | `string` | none | Extra class on the section. |

## Notes
- Fills one full screen (min-height 100svh). The headline scales with the container (up to 7rem); a theme-aware scrim keeps body text readable over the mesh.
- Hard-coded content with no prop to override: the product "Cadence", its copy, and a "Teams at these companies plan with Cadence" strip of fictional, name-only brands (Northwind, Halden, Quill, Brightline, Fernway, Ostra, Kestrel). No logo files are requested.
- Mesh colours are authored per theme in the block's CSS. Under reduced motion the mesh holds still and only opacity fades.

Source: arc-library `registry/blocks/hero-section` (hero-cadence.tsx)
