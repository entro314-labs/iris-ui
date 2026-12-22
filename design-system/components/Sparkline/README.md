# Sparkline

A compact trend, drawn as a solid area or a bold line coloured by its value, with a label, headline value and change. It draws in once on view and can be scrubbed point by point.

## When to use

- Beside a KPI in a stat card, a table row or a list, where the shape of the trend matters more than exact values.
- When people may want to read individual points: pass `labels` and `formatValue` so scrubbing shows a dated, formatted value.
- Not for comparing discrete periods with axes; use `BarChart`. For several series or a readable value axis, use `LineChart`.

## Usage

```js
const { Sparkline } = window.Iris

h(Sparkline, {
  label: 'Storage used',
  value: '4.21 GiB',
  change: '+0.32 GiB',
  data: [3.89, 3.95, 3.99, 4.04, 4.09, 4.15, 4.21],
  labels: ['15 Oct', '16 Oct', '17 Oct', '18 Oct', '19 Oct', '20 Oct', '21 Oct'],
  formatValue: (v) => v.toFixed(2) + ' GiB',
})
```

## Props

| Prop               | Type                                             | Default        | Description                                                                                                                                                                             |
| ------------------ | ------------------------------------------------ | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data`             | `number[]`                                       | required       | Ordered values, oldest first. A single value is drawn flat.                                                                                                                             |
| `label`            | `string`                                         | required       | Names the measure; shown in the caption and used in the accessible name.                                                                                                                |
| `value`            | `string`                                         | —              | Headline at rest, already formatted. While scrubbing it is replaced by the scrubbed point.                                                                                              |
| `change`           | `string`                                         | —              | Aside next to the headline at rest, such as `+12%`. Coloured by `tone`.                                                                                                                 |
| `tone`             | `"accent" \| "success" \| "warning" \| "danger"` | `"accent"`     | Colour of the plot and the change. `accent` colours the plot by value, along the chart ramp from the lowest point to the highest; the others are one solid hue.                         |
| `width` / `height` | `number`                                         | `160` / `52`   | Aspect ratio of the plot. The plot fills its container's width and keeps this ratio.                                                                                                    |
| `labels`           | `string[]`                                       | —              | One label per point (such as a date); replaces the change while that point is scrubbed.                                                                                                 |
| `formatValue`      | `(value, index) => string`                       | grouped number | Formats a scrubbed point. Match it to the format of `value`.                                                                                                                            |
| `area`             | `boolean`                                        | `true`         | Fills the plot under the line with a solid block.                                                                                                                                       |
| `interactive`      | `boolean`                                        | `true`         | Pointer and keyboard scrubbing. Turn off in dense lists to save tab stops.                                                                                                              |
| `surface`          | `'plain' \| 'flood'`                             | `'plain'`      | `flood` makes the sparkline a card of its own, in the ramp colour of the value being read, with the data in white. It brings its own padding and radius, so do not wrap it in a `Card`. |

## Notes

- Keyboard: when `interactive`, the plot is a focusable `role="slider"`. Arrow keys move one point, Page Up/Down about a sixth of the series, Home/End jump to the ends, Escape returns to the latest value. `aria-valuetext` reads the label (or position) and value.
- The SVG is hidden from assistive technology; the figure carries an `aria-label` built from `label`, `value` and `change`.
- Style: Tiles (see `@/lib/tiles`): straight segments over a solid area with soft corners at its foot. The area keeps some height under the lowest point, so it does not start at zero. A ring marks the latest point of a line; while scrubbing it marks the point read, on a stem through the area, and the later stretch steps back.
- `surface: 'flood'` draws the line in white on a card that takes the colour of the value being read: the latest at rest, the scrubbed point otherwise.
- Motion: the line draws in once when half visible, the ring lands after, and new `data` morphs from the current shape. With reduced motion the finished line shows at once.
- Width follows the container; give the parent a width (the sparkline has no intrinsic width beyond `width`).
- Reads `--ramp-low`, `--ramp-mid`, `--ramp-high`, `--on-ramp`, `--accent-ink`, `--green`, `--orange`, `--red`, `--line`, `--line-strong`, `--ink`, `--ink-2` and `--surface`; `flood` also reads the `--flood-*` tokens and `--on-flood`.
