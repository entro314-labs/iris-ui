# SignalLine

A decorative waveform, a calm line with a few spikes and a faded area beneath, that draws itself once and then breathes slowly.

## When to use

- Behind a hero or section heading, to give a product page a quiet sense of something live.
- As a thin separator between two blocks of figures, in the `neutral` tone.
- Not for data; use `Sparkline` or `LineChart` for values over time. Not for a plain divider; use a border. For a band between page sections, use `WaveDivider`.

## Usage

```js
const { SignalLine } = window.Iris;

// Behind a heading: size the box, the line fills it.
h("div", { style: { position: "absolute", inset: "auto 0 0 0", height: 110 } }, h(SignalLine));

// As a separator
h(
  "div",
  { style: { height: 24 } },
  h(SignalLine, {
    tone: "neutral",
    strokeWidth: 1.5,
    spikes: [
      { x: 0.3, height: 0.5 },
      { x: 0.62, height: 0.8 },
    ],
  }),
);
```

## Props

| Prop          | Type                              | Default    | Description                                                                                                                                |
| ------------- | --------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `spikes`      | `{ x: number; height: number }[]` | 6 spikes   | Where the line spikes: `x` across the width and `height` of the tallest rise, both 0 to 1. Spikes too close to the one before are skipped. |
| `tone`        | `"accent" \| "neutral"`           | `"accent"` | `accent` runs from `--series-4` through `--accent` to `--series-2`; `neutral` uses ink.                                                    |
| `strokeWidth` | `number`                          | `2`        | Line weight in px, kept the same however the line is stretched.                                                                            |
| `className`   | `string`                          | —          | Classes on the SVG. It fills its box (`size-full`), so size the parent or pass a height here.                                              |

## Notes

- Decorative: the SVG is `aria-hidden`. Put any meaning in the text next to it.
- It stretches to its box (`preserveAspectRatio="none"`); the stroke stays the same weight, the spikes stretch with the box.
- Motion: the line is uncovered from left to right once on load (1.6s), then the whole mark breathes between full and 60% opacity every 5s. With reduced motion it is drawn and still from the start. Rendering is deterministic, so server and client output match.
- Reads `--accent`, `--series-2`, `--series-4`, `--ink-2` and `--ink-3`. Gradient ids come from `useId`, so several lines on one page do not clash.
