# WaterfallChart

How rises and falls build from one total to another: the running total flows as a glowing ribbon, each change is a wash of light from the level before to the level after, totals stand as pillars of light, and a scrubber reads the running total at any step.

## When to use

- A bridge between two totals: monthly recurring revenue from opening through new, expansion, contraction and churn to closing; visitors this week against last, by channel.
- Rises in green, falls in red, totals in ink. `baseline: 'fit'` starts the axis under the lowest level so small changes beside large totals stay readable.
- Not for a measure over time; use `BarChart` or `LineChart`. Not for parts of one whole; use `DonutChart` or `CompositionBars`.

## Usage

```js
const { WaterfallChart } = window.Iris

h(WaterfallChart, {
  steps: [
    { key: 'open', label: 'Opening MRR', axisLabel: 'Opening', value: 18240, kind: 'total' },
    { key: 'new', label: 'New customers', axisLabel: 'New', value: 3120 },
    { key: 'churn', label: 'Churn', value: -1540 },
  ],
  label: 'MRR movements, November 2026',
  unit: 'EUR',
  closingLabel: 'Closing MRR',
  baseline: 'fit',
})
```

## Props

| Prop           | Type                                                                                              | Default        | Description                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------- | -------------- | --------------------------------------------------------------------------- |
| `steps`        | `{ key: string; label: string; axisLabel?: string; value: number; kind?: 'change' \| 'total' }[]` | required       | Changes add to the running total; a `total` stands from zero and resets it. |
| `label`        | `string`                                                                                          | required       | Names the chart.                                                            |
| `unit`         | `string`                                                                                          | —              | Unit after values.                                                          |
| `closingLabel` | `string`                                                                                          | —              | Adds a closing total bar with this name.                                    |
| `baseline`     | `'zero' \| 'fit'`                                                                                 | `'zero'`       | Where the value axis starts.                                                |
| `height`       | `number`                                                                                          | `240`          | Plot height in pixels.                                                      |
| `locale`       | `string`                                                                                          | `"en-US"`      | Language of the number formats.                                             |
| `formatValue`  | `(value: number) => string`                                                                       | grouped number | Formats the headline, readout and table; bar labels use compact numbers.    |
| `labels`       | `Partial<WaterfallChartLabels>`                                                                   | English        | Words for the headline, the readout and the table headers.                  |
| `className`    | `string`                                                                                          | —              | Merged onto the root.                                                       |

## Notes

- Headline: the closing level and the change from the first total at rest; the running total and the step's change while scrubbing.
- Keyboard: the plot is a slider; arrow keys move between steps, Home and End go to the ends, Escape returns to the closing level. A hidden table lists every change and running total.
- Style: Aurora (see `@/lib/aurora`): a hue sweep along the ribbon, a glow under its line, an area that dissolves into the surface and a faint ambient light from below.
- Motion: the ribbon draws in from the left, each change washes in after it, and new values morph along the ribbon. Reduced motion shows it at once.
- Reads `--series-1`, `--series-2`, `--series-4`, `--green`, `--red`, `--ink`, `--line` and `--surface`.
