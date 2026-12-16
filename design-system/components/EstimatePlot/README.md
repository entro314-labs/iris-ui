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

| Prop             | Type                                                                                          | Default          | Description                                         |
| ---------------- | --------------------------------------------------------------------------------------------- | ---------------- | --------------------------------------------------- |
| `estimates`      | `{ key: string; label: string; value: number; low: number; high: number; detail?: string }[]` | required         | One row each: the estimate and its interval's ends. |
| `label`          | `string`                                                                                      | required         | Names the chart.                                    |
| `reference`      | `number`                                                                                      | `0`              | The line an interval must clear.                    |
| `referenceLabel` | `string`                                                                                      | —                | Names the reference on the axis, such as "Control". |
| `better`         | `'higher' \| 'lower'`                                                                         | `'higher'`       | Which side of the reference is good.                |
| `unit`           | `string`                                                                                      | —                | Unit after values, such as `%`.                     |
| `locale`         | `string`                                                                                      | `"en-US"`        | Language of the number formats.                     |
| `formatValue`    | `(value: number) => string`                                                                   | signed with unit | Formats the estimate, readout and table.            |
| `labels`         | `Partial<EstimatePlotLabels>`                                                                 | English          | Verdict names and the readout's words.              |
| `className`      | `string`                                                                                      | —                | Merged onto the root.                               |

## Notes

- Colours follow the verdict: green for better, red for worse, grey for an interval that crosses the reference.
- Pointing at a row reads its estimate, interval and verdict above the plot and steps the others back. The keyboard reads the rows in turn; a hidden table lists them.
- Style: Aurora (see `@/lib/aurora`): each interval is a glowing beam, brightest at the estimate and fading toward its ends as the likelihood does, over a faint light in the verdict colours.
- Motion: beams grow outward from their estimate, row by row, and the estimate settles on top; new results glide. Reduced motion shows them at once.
