# DotGridSpotlight

A background grid of dots that fills its parent, the dots near the pointer growing and brightening into a soft spotlight.

## When to use

- Behind a hero, an empty state or a feature panel that should respond to the pointer without moving anything.
- Not behind dense text or data, where the dots compete with what people read. Not as the only cue for anything: it is decoration and is hidden from assistive technology.

## Usage

```js
const { DotGridSpotlight } = window.Iris;

h(
  "section",
  { style: { position: "relative", overflow: "hidden", height: 320 } },
  h(DotGridSpotlight, { spacing: 12 }),
  h("h2", { style: { position: "relative" } }, "Branch your database like code"),
);
```

## Props

| Prop                | Type     | Default              | Description                                                  |
| ------------------- | -------- | -------------------- | ------------------------------------------------------------ |
| `dotColor`          | `string` | `var(--line-strong)` | Colour of the dots at rest. Any CSS colour, tokens included. |
| `activeDotColor`    | `string` | `var(--ink-3)`       | Colour of the dots inside the spotlight.                     |
| `spacing`           | `number` | `10`                 | Distance between dots, in px.                                |
| `baseRadius`        | `number` | `1`                  | Radius of a dot at rest, in px.                              |
| `activeRadius`      | `number` | `2`                  | Radius of the dot under the pointer, in px.                  |
| `interactionRadius` | `number` | `128`                | Radius of the spotlight, in px.                              |
| `activeMaxAlpha`    | `number` | `1`                  | Opacity of a lit dot at the centre of the spotlight, 0 to 1. |
| `activeMinAlpha`    | `number` | `0.5`                | Opacity of a lit dot at the edge of the spotlight, 0 to 1.   |
| `className`         | `string` | —                    | Extra classes on the canvas.                                 |

## Notes

- The canvas is absolutely positioned over its parent, so the parent must be positioned (`relative`) and should clip (`overflow: hidden`). Give the content `position: relative` to sit above the dots.
- It follows the pointer anywhere over the parent, content included, since it listens on the parent and the canvas ignores pointer events. Touch is ignored.
- The grid is centred in the parent and redrawn at the device pixel ratio when the parent resizes. Colours are read from the tokens on every frame, and the grid redraws when the theme changes.
- It fades in once drawn (480 ms, none under reduced motion). The spotlight follows the pointer without animation of its own, so reduced motion keeps it.
