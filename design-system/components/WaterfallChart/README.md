# WaterfallChart

How rises and falls build from one total to another: each change is a floating block from the level before to the level after, totals stand from the foot of the plot, and a scrubber reads the running total at any step.

## When to use

- A bridge between two totals: monthly recurring revenue from opening through new, expansion, contraction and churn to closing; visitors this week against last, by channel.
- Rises in green, falls in red, totals in the ramp colour of their level. `baseline: 'fit'` starts the axis under the lowest level so small changes beside large totals stay readable.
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

| Prop           | Type                                                                                              | Default        | Description                                                                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `steps`        | `{ key: string; label: string; axisLabel?: string; value: number; kind?: 'change' \| 'total' }[]` | required       | Changes add to the running total; a `total` stands from zero and resets it.                                                                                                         |
| `label`        | `string`                                                                                          | required       | Names the chart.                                                                                                                                                                    |
| `unit`         | `string`                                                                                          | —              | Unit after values.                                                                                                                                                                  |
| `closingLabel` | `string`                                                                                          | —              | Adds a closing total bar with this name.                                                                                                                                            |
| `baseline`     | `'zero' \| 'fit'`                                                                                 | `'zero'`       | Where the value axis starts.                                                                                                                                                        |
| `height`       | `number`                                                                                          | `240`          | Plot height in pixels.                                                                                                                                                              |
| `locale`       | `string`                                                                                          | `"en-US"`      | Language of the number formats.                                                                                                                                                     |
| `formatValue`  | `(value: number) => string`                                                                       | grouped number | Formats the headline, readout and table; bar labels use compact numbers.                                                                                                            |
| `labels`       | `Partial<WaterfallChartLabels>`                                                                   | English        | Words for the headline, the readout and the table headers.                                                                                                                          |
| `surface`      | `'plain' \| 'flood'`                                                                              | `'plain'`      | `flood` makes the chart a card of its own, in the ramp colour of the value being read, with the data in white. It brings its own padding and radius, so do not wrap it in a `Card`. |
| `className`    | `string`                                                                                          | —              | Merged onto the root.                                                                                                                                                               |

## Notes

- Headline: the closing level and the change from the first total at rest; the running total and the step's change while scrubbing.
- Keyboard: the plot is a slider; arrow keys move between steps, Home and End go to the ends, Escape returns to the closing level. A hidden table lists every change and running total.
- Style: Tiles (see `@/lib/tiles`): solid blocks with soft corners that wear their number, or show it just outside when they are too short. The step being read turns to ink. A slanted cut across a total says a fitted axis does not start at zero.
- `surface: 'flood'` puts the data in white on a card that takes the colour of the running total being read; falls are outlined, so they stay apart from rises without colour.
- Motion: the blocks build one after another, each growing from where the one before left the total, and new values morph in place. Reduced motion shows them at once.
- Reads `--ramp-low`, `--ramp-mid`, `--ramp-high`, `--on-ramp`, `--green`, `--red`, `--on-status`, `--ink`, `--line`, `--line-strong` and `--surface`; `flood` also reads the `--flood-*` tokens and `--on-flood`.
