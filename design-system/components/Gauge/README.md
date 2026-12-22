# Gauge

A thick 270-degree ring of separate blocks that shows one value against a known range, with optional labelled thresholds that split and colour the ring and name its state.

## When to use

- A single reading against fixed bounds: storage, a quota, a seat count, a health score.
- When the state matters as much as the number; add `thresholds` so the band label (Healthy, Filling up, Critical) is spelled out, not left to colour.
- Not for task progress; use `Progress` or `ProgressRing`. For plan limits, use `UsageMeter`. Not for a trend over time; use `Sparkline` or `LineChart`.

## Usage

```js
const { Gauge } = window.Iris

h(Gauge, {
  label: 'Monthly pageviews',
  value: 71,
  detail: '17,750 of 25,000',
  thresholds: [
    { from: 0, tone: 'success', label: 'Healthy' },
    { from: 70, tone: 'warning', label: 'Filling up' },
    { from: 90, tone: 'danger', label: 'Critical' },
  ],
})
```

## Props

| Prop         | Type                                             | Default    | Description                                                                                                                                                              |
| ------------ | ------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `value`      | `number`                                         | required   | Current value between `min` and `max`. The readout shows it as a percentage of the range.                                                                                |
| `min`        | `number`                                         | `0`        | Lower bound.                                                                                                                                                             |
| `max`        | `number`                                         | `100`      | Upper bound.                                                                                                                                                             |
| `label`      | `string`                                         | required   | What is measured; shown under the ring.                                                                                                                                  |
| `detail`     | `string`                                         | —          | Secondary caption, such as `2.6 of 10 GiB`.                                                                                                                              |
| `tone`       | `"accent" \| "success" \| "warning" \| "danger"` | `"accent"` | Ring colour when no threshold applies. `accent` takes the chart ramp, from cool at `min` to warm at `max`.                                                               |
| `thresholds` | `{ from: number; tone; label: string }[]`        | —          | Bands by starting value, in the same units as `value`. The highest band reached sets the tone and shows its label inside the ring.                                       |
| `surface`    | `'plain' \| 'flood'`                             | `'plain'`  | `flood` makes the gauge a card of its own, in the ramp colour of its value, with the ring in white. It brings its own padding and radius, so do not wrap it in a `Card`. |

## Notes

- Accessibility: the ring is a `role="meter"` with min, max, current value and `aria-valuetext` including the band label. The SVG and the animated digits are hidden from assistive technology.
- Motion: the ring fills once when half in view, then springs to new values; the band label changes exactly as the count crosses a threshold. With reduced motion it jumps straight to the value.
- Style: Tiles (see `@/lib/tiles`): the ring is a row of solid blocks with soft corners over a quiet track. Without thresholds it is ten equal steps along the ramp; with them it has one block per band in that band's colour, so the gaps show where the next state begins. The label inside the ring still names the state.
- `surface: 'flood'` fills the blocks in white on a card that takes the colour of the value; the band label names the state there.
- Size: up to 176px wide and scales down in narrower columns. Centre it in its container.
- Reads `--ramp-low`, `--ramp-mid`, `--ramp-high`, `--accent`, `--accent-ink`, `--green`, `--orange`, `--red`, `--hover-2`, `--ink`, `--ink-2` and `--ink-3`; `flood` also reads the `--flood-*` tokens and `--on-flood`.
