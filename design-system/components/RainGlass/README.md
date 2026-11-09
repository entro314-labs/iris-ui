# RainGlass

A background of rain on a fogged window that fills its parent: drops land, merge and run, each a small lens on the view behind, and dragging across the glass wipes the fog away until it mists over again.

## When to use

- Behind a calm hero or an empty state that should feel like a quiet moment: a notes app's start page, a "nothing scheduled" screen.
- Where the content on top is short and set large, so it reads over moving texture.
- Not behind dense text, forms or data. Not as the only cue for anything: it is decoration and hidden from assistive technology. For a static or pointer-only texture, use `DotGridSpotlight`.

## Usage

```js
const { RainGlass } = window.Iris

h(
  'section',
  { style: { position: 'relative', overflow: 'hidden', height: 360 } },
  h(RainGlass, { rain: 0.5 }),
  h('h2', { style: { position: 'relative' } }, 'Three quiet pages before the day begins'),
)
```

## Props

| Prop          | Type      | Default | Description                                                        |
| ------------- | --------- | ------- | ------------------------------------------------------------------ |
| `rain`        | `number`  | `0.6`   | How hard it rains, from 0 (a few drops) to 1 (a downpour).         |
| `interactive` | `boolean` | `true`  | Lets a mouse or pen drag wipe the fog and the drops off the glass. |
| `className`   | `string`  | –       | Extra classes on the canvas.                                       |

## Notes

- The canvas is absolutely positioned over its parent, so the parent must be positioned (`relative`) and should clip (`overflow: hidden`). Give the content `position: relative` to sit above it. The canvas ignores pointer events; wiping listens on the parent and skips presses on links, buttons and fields.
- Drawn with WebGL 2 and no libraries. The view behind the glass is painted from the tokens (a flat skyline in `canvas`, `line-soft`, `line` and `line-strong` with windows and street lights in `accent` and `series-2` to `series-4`), and the fog is `--rain-glass-fog`, `page` by default (set the variable on the canvas through `className` to match another ground). Both repaint when the theme changes. Without WebGL 2 nothing is drawn and the parent's background shows.
- It fades in once drawn (480 ms). The rain stops while the parent is off screen or the tab is hidden, and resumes when it comes back.
- Reduced motion keeps a still frame of settled drops; wiping still works and redraws only where the glass was wiped.
- Wiping has no keyboard equivalent on purpose: it is decoration with no state or meaning. Touch is left to scrolling.
