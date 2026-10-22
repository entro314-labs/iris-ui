# HeroMesh

A decorative, slowly drifting mesh gradient with film grain, drawn with WebGL behind a hero or section, with its colours read from CSS custom properties.

## When to use

- Behind your own hero or closing section when you want soft colour and motion without an image.
- When light and dark themes need different palettes: set `--mesh-*` per theme and the canvas follows a theme switch.
- Not as content: it is `aria-hidden` and carries no meaning. For a full hero with copy and actions use `HeroSection`.

## Usage

```js
const { HeroMesh } = window.Iris;

// The parent must be positioned; the mesh fills it (position: absolute; inset: 0).
h(
  "section",
  {
    style: {
      position: "relative",
      isolation: "isolate",
      minHeight: 480,
      "--mesh-base": "var(--page)",
      "--mesh-1": "color-mix(in oklab, var(--accent) 34%, var(--page))",
      "--mesh-2": "color-mix(in oklab, var(--accent-tint) 70%, var(--page))",
    },
  },
  h(HeroMesh, {
    points: [
      { x: 0.1, y: 0.9, spread: 0.7 },
      { x: 0.9, y: 0.12, spread: 0.66 },
    ],
    grain: 0.45,
    speed: 0.5,
  }),
  h("div", { style: { position: "relative" } }, "An inbox that follows your energy"),
);
```

## Props

| Prop        | Type              | Default  | Description                                                                                                                                                        |
| ----------- | ----------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `points`    | `HeroMeshPoint[]` | required | Up to 8 points `{ x, y, spread }`: position as a fraction of the box (0 to 1 from the top left) and reach (0.15 to 1.2). Point n takes its colour from `--mesh-n`. |
| `grain`     | `number`          | `0.35`   | Film grain, 0 to 1.                                                                                                                                                |
| `speed`     | `number`          | `1`      | Drift speed; 1 loops every 20 seconds, 0 holds still.                                                                                                              |
| `className` | `string`          | none     | Class on the mesh element, a good place to set the `--mesh-*` colours per theme (for example `[--mesh-1:…] dark:[--mesh-1:…]`).                                    |
| `style`     | `CSSProperties`   | none     | Inline style merged over the static CSS fallback.                                                                                                                  |

## Notes

- Colours: `--mesh-base` and `--mesh-1` to `--mesh-8`, any CSS colour (tokens and `color-mix()` work, since values are resolved in the browser). It re-reads them when `data-theme`, `data-accent` or `class` changes on `<html>`, or the colour scheme changes.
- Before the canvas paints (and when WebGL is unavailable) a static CSS rendering of the same mesh shows; the canvas fades in over it.
- Performance: draws at 30 fps, only while on screen and the tab is visible. Under reduced motion it draws one still frame.
- The element is `position: absolute; inset: 0; pointer-events: none`, so give the parent `position: relative` and put your content above it.
