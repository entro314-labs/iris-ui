# HeroCadence

A designed full-screen minimal hero: very large type over a slowly drifting, grainy mesh gradient, with actions to the right and a strip of sibling products along the bottom edge, shown here for Anasa, a local-first notes app.

## When to use

- As a reference for an editorial, type-led landing page, or as a starting point to fork.
- When there is no product screenshot to show and the mesh and type carry the mood.
- Not with your own copy as-is: headline, description, fine print and the product strip are authored in the block. For your own content use `HeroSection` with `variant: "minimal"` and `title`, or put your own markup over `HeroMesh`.

## Usage

```js
const { HeroCadence } = window.Iris;

h(HeroCadence, {
  primaryAction: { label: "Download for Mac", href: "/download" },
  secondaryAction: { label: "Windows and Linux", href: "/download#other" },
});
```

## Props

| Prop              | Type         | Default           | Description                                          |
| ----------------- | ------------ | ----------------- | ---------------------------------------------------- |
| `primaryAction`   | `HeroAction` | Download for Mac  | `{ label, href?, onClick?, external?, doneLabel? }`. |
| `secondaryAction` | `HeroAction` | Windows and Linux | Same shape.                                          |
| `animateIn`       | `boolean`    | `true`            | Plays the staggered entrance once on mount.          |
| `className`       | `string`     | none              | Extra class on the section.                          |

## Notes

- Fills one full screen (min-height 100svh). The headline scales with the container (up to 7rem); a theme-aware scrim keeps body text readable over the mesh.
- Hard-coded content with no prop to override: the Anasa copy and a "More from the same studio" strip of seven product names set as text (CapyDB, notdocs, MyRoomie, Meltemi, Entrolytics, Nami, mpath). Narrow containers show six.
- Mesh colours are authored per theme in the block. Under reduced motion the mesh holds still and only opacity fades.
