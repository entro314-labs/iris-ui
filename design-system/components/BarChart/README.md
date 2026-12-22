# BarChart

A column chart for a run of days, weeks, months or minutes, with an average headline, an average reference line and a scrubber that reads any bar; with `series`, each bar stacks or groups several measures.

## When to use

- One measure across a short run of periods (a week, two weeks, a quarter by month) where people compare each period against the rest and the average.
- Switching ranges: stable `key`s (ISO dates) let bars morph instead of redrawing.
- Several measures per period: `layout: 'stacked'` when they add up to a whole (events per day by event name), `layout: 'grouped'` when they are compared side by side (visitors beside pageviews).
- Values that rise and fall: a negative value hangs below a zero line, such as churned users under new, retained and resurrected ones. A stacked chart with negative parts marks each bar's net with an ink line, and its headline reads the net.
- A live window, such as the last 30 minutes refreshed every few seconds: a bar whose key is new joins on the right and the one whose key is gone slides out on the left.
- Not for a compact trend beside a number; use `Sparkline`. Not for a year of daily activity; use `ActivityHeatmap`. Not for a continuous trend of several series; use `LineChart`.

## Usage

```js
const { BarChart } = window.Iris

const days = [
  { key: '2026-10-15', label: 'Thu 15 Oct', axisLabel: 'T', value: 58 },
  { key: '2026-10-16', label: 'Fri 16 Oct', axisLabel: 'F', value: 47 },
  { key: '2026-10-17', label: 'Sat 17 Oct', axisLabel: 'S', value: 12 },
]

h(BarChart, {
  data: days,
  label: 'Attention asked',
  period: '15–17 Oct 2026',
  unit: 'min',
  averageLabel: 'Daily attention asked',
})

// Several measures per bar
h(BarChart, {
  data: [
    {
      key: '2026-10-20',
      label: 'Tue 20 Oct',
      axisLabel: '20 Oct',
      values: { signup_click: 39, add_to_cart: 31, checkout: 12 },
    },
    {
      key: '2026-10-21',
      label: 'Wed 21 Oct',
      axisLabel: '21 Oct',
      values: { signup_click: 36, add_to_cart: 27, checkout: 14 },
    },
  ],
  series: [
    { key: 'signup_click', label: 'signup_click' },
    { key: 'add_to_cart', label: 'add_to_cart' },
    { key: 'checkout', label: 'checkout' },
  ],
  layout: 'stacked',
  label: 'Events',
  period: '20–21 Oct 2026',
  averageLabel: 'Events per day',
})
```

## Props

| Prop            | Type                                                                  | Default           | Description                                                                                                                                                                                                                                 |
| --------------- | --------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data`          | `{ key: string; label: string; axisLabel?: string; value: number }[]` | required          | Bars in order. `label` is the full name for the headline and screen readers; `axisLabel` is the short tick under the bar (omit to keep the axis quiet). With `series`, each datum has `values: Record<string, number>` in place of `value`. |
| `series`        | `{ key: string; label: string; color?: string }[]`                    | —                 | The measures in each bar, in stacking order from the baseline. Colors default to `--series-1` to `--series-4`.                                                                                                                              |
| `layout`        | `'stacked' \| 'grouped'`                                              | `'stacked'`       | With `series`: stacked bars total their parts, and the headline and average read the total; grouped bars stand side by side, and the headline and average read the first series.                                                            |
| `label`         | `string`                                                              | required          | What is measured; names the chart for assistive technology.                                                                                                                                                                                 |
| `period`        | `string`                                                              | required          | The range on show, under the headline.                                                                                                                                                                                                      |
| `unit`          | `string`                                                              | —                 | Unit after each value, such as `min`.                                                                                                                                                                                                       |
| `averageLabel`  | `string`                                                              | `"Daily average"` | Headline label at rest.                                                                                                                                                                                                                     |
| `valueLabel`    | `string`                                                              | `"Total"`         | Headline label while a bar is scrubbed.                                                                                                                                                                                                     |
| `categoryLabel` | `string`                                                              | `"Day"`           | First column header of the hidden data table.                                                                                                                                                                                               |
| `showAverage`   | `boolean`                                                             | `true`            | Draws the average as a dashed reference line.                                                                                                                                                                                               |
| `height`        | `number`                                                              | `176`             | Plot height in pixels; width follows the container.                                                                                                                                                                                         |
| `formatValue`   | `(value: number) => string`                                           | grouped number    | Formats values and ticks.                                                                                                                                                                                                                   |
| `surface`       | `'plain' \| 'flood'`                                                  | `'plain'`         | `flood` makes the chart a card of its own, in the ramp colour of the value being read, with the data in white. It brings its own padding and radius, so do not wrap it in a `Card`.                                                         |

## Notes

- Keyboard: the plot is a slider. Arrow keys move between bars, Page Up/Down jump up to seven, Home/End go to the ends, Escape returns to the average.
- Accessibility: exposed as an image with a summary (average, highest, lowest), plus a visually hidden table of every value; range changes are announced politely.
- Style: Tiles (see `@/lib/tiles`): each bar is a solid block with soft corners. A single measure takes its colour from its value, along the ramp from the lowest bar (`--ramp-low`) to the highest (`--ramp-high`), and wears its number when every bar has room for one; the scrubbed bar turns to ink. With `series`, each part keeps its series colour and the other bars step back while one is scrubbed. The average runs behind the bars.
- `surface: 'flood'` puts the data in white on a card that takes the colour of the value being read: the average at rest, the scrubbed bar otherwise.
- Motion: bars grow in on view and morph between ranges; when the data moves along by whole bars (a live window), the bars that stay glide over and the oldest slides out while the newest grows in. Reduced motion shows every change at once.
- With `series`, a legend under the headline shows each series' average, or its value in the scrubbed bar, and the hidden table has a column per series (plus the total when stacked).
- A scrubbed bar keeps its readout while a live window moves under it. Only a change of `period` is announced to screen readers, so a refreshing window stays quiet.
- The value axis is fixed at four rows or fewer on 1/2/3/5 steps, so gridlines stay put across ranges.
- Reads `--ramp-low`, `--ramp-mid`, `--ramp-high`, `--on-ramp`, `--series-1` to `--series-4`, `--surface`, `--ink`, `--line`, `--line-strong`, `--ink-2` and `--ink-3`; `flood` also reads `--flood-low`, `--flood-mid`, `--flood-high` and `--on-flood`.
