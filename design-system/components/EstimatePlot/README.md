# EstimatePlot

Point estimates with their intervals against a reference line, such as A/B test lifts over control, each with a verdict: better, worse or unclear.

## When to use

- Experiment results: each variant's lift over control with its confidence interval. Only an interval wholly on one side of the reference earns a verdict.
- Any estimate that comes with uncertainty: conversion by segment with its interval, a forecast against a target.
- Not for exact values without uncertainty; use `BarList` or `BarChart`.

## Usage

```js
const { EstimatePlot } = window.Iris

h(EstimatePlot, {
  estimates: [
    { key: 'short', label: 'Shorter signup form', detail: 'n = 4,210', value: 4.2, low: 1.1, high: 7.3 },
    { key: 'banner', label: 'Cookie-free banner', detail: 'n = 4,050', value: -3.4, low: -6.2, high: -0.6 },
  ],
  label: 'Lift in signups over control',
  unit: '%',
  referenceLabel: 'Control',
})
```

## Props

| Prop             | Type                                                                                          | Default          | Description                                                                                                                                                                            |
| ---------------- | --------------------------------------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `estimates`      | `{ key: string; label: string; value: number; low: number; high: number; detail?: string }[]` | required         | One row each: the estimate and its interval's ends.                                                                                                                                    |
| `label`          | `string`                                                                                      | required         | Names the chart.                                                                                                                                                                       |
| `reference`      | `number`                                                                                      | `0`              | The line an interval must clear.                                                                                                                                                       |
| `referenceLabel` | `string`                                                                                      | —                | Names the reference on the axis, such as "Control".                                                                                                                                    |
| `better`         | `'higher' \| 'lower'`                                                                         | `'higher'`       | Which side of the reference is good.                                                                                                                                                   |
| `unit`           | `string`                                                                                      | —                | Unit after values, such as `%`.                                                                                                                                                        |
| `locale`         | `string`                                                                                      | `"en-US"`        | Language of the number formats.                                                                                                                                                        |
| `formatValue`    | `(value: number) => string`                                                                   | signed with unit | Formats the estimate, readout and table.                                                                                                                                               |
| `labels`         | `Partial<EstimatePlotLabels>`                                                                 | English          | Verdict names and the readout's words.                                                                                                                                                 |
| `surface`        | `'plain' \| 'flood'`                                                                          | `'plain'`        | `flood` makes the chart a card of its own, in the ramp colour of the estimate being read, with the data in white. It brings its own padding and radius, so do not wrap it in a `Card`. |
| `className`      | `string`                                                                                      | —                | Merged onto the root.                                                                                                                                                                  |

## Notes

- Colours follow the verdict: green for better, red for worse, grey for an interval that crosses the reference. Each row also names its verdict, so colour is never the only sign.
- Pointing at a row reads its estimate, interval and verdict above the plot and steps the others back. The keyboard reads the rows in turn; a hidden table lists them.
- Style: Tiles (see `@/lib/tiles`): each interval is a solid tile in its verdict's colour with the estimate as a hole in it. The reference line runs in a channel of the surface colour, so it visibly cuts every interval that spans it.
- `surface: 'flood'` puts the data in white on a card that takes the colour of the estimate being read, or of the average estimate at rest: better is solid, unclear is fainter, worse is an outline.
- Motion: tiles grow outward from their estimate, row by row, and the estimate settles on it; new results glide. Reduced motion shows them at once.
- Reads `--green`, `--red`, `--on-status`, `--hover-2`, `--surface`, `--ink`, `--ink-2`, `--ink-3` and `--line`; `flood` also reads `--flood-low`, `--flood-mid`, `--flood-high` and `--on-flood`.
