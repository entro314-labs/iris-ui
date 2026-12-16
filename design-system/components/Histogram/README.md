# Histogram

The spread of one measure in bins, with median and percentile markers, verdict bands such as Core Web Vitals thresholds, and a scrubber that reads any bin.

## When to use

- Skewed measures where an average misleads: page load time, session length, time to value, days active per month. `scale: 'log'` spaces bins by ratio for long tails.
- Thresholds that matter more than averages: `bands` tint the plot, colour the bars and list the share of values in each band.
- Not for a measure over time; use `LineChart` or `BarChart`. Not for comparing spreads across groups; use `BoxPlot`.

## Usage

```js
const { Histogram } = window.Iris

h(Histogram, {
  values: lcpSamples,
  label: 'Largest Contentful Paint',
  unit: 'ms',
  markers: ['p75', 'median'],
  bands: [
    { to: 2500, label: 'Good', tone: 'good' },
    { to: 4000, label: 'Needs improvement', tone: 'warning' },
    { label: 'Poor', tone: 'danger' },
  ],
})
```

## Props

| Prop          | Type                                                                                   | Default                       | Description                                                                                 |
| ------------- | -------------------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------- |
| `values`      | `number[]`                                                                             | —                             | Raw samples, binned by the chart.                                                           |
| `bins`        | `{ from: number; to: number; count: number }[]`                                        | —                             | Bins counted elsewhere (such as by the database). Markers are then estimated within a bin.  |
| `label`       | `string`                                                                               | required                      | Names the chart.                                                                            |
| `unit`        | `string`                                                                               | —                             | Unit after values.                                                                          |
| `binCount`    | `number`                                                                               | from the spread               | Bins for raw values; by default the Freedman–Diaconis width, kept between 6 and 48.         |
| `scale`       | `'linear' \| 'log'`                                                                    | `'linear'`                    | `log` spaces bins and the axis by ratio.                                                    |
| `markers`     | `('median' \| 'mean' \| 'p75' \| 'p90' \| 'p95' \| 'p99')[]`                           | `['median', 'p75']`           | Dashed lines at these statistics. The first is the headline at rest; the rest sit under it. |
| `bands`       | `{ to?: number; label: string; tone: 'good' \| 'warning' \| 'danger' \| 'neutral' }[]` | —                             | Ranges with a verdict, in order; the last may leave out `to`.                               |
| `height`      | `number`                                                                               | `200`                         | Plot height in pixels.                                                                      |
| `locale`      | `string`                                                                               | `"en-US"`                     | Language of the default formats.                                                            |
| `formatValue` | `(value: number) => string`                                                            | fewer decimals as values grow | Formats values on the axis, markers and readout.                                            |
| `labels`      | `Partial<HistogramLabels>`                                                             | English                       | Marker names and the readout's words.                                                       |
| `className`   | `string`                                                                               | —                             | Merged onto the root.                                                                       |

## Notes

- Scrubbing a bin reads its count, its range, its share of all values and the share at or below it, so "how many load in under 2.5 s" is one hover away.
- Keyboard: the plot is a slider; arrow keys move between bins, Home and End go to the ends, Escape returns to the headline. A hidden table lists every bin.
- Motion: bars grow from the baseline left to right on first view and spring to new counts; markers slide to new values. Reduced motion shows changes at once.
- Reads `--accent`, `--green`, `--orange`, `--red`, `--ink`, `--line` and `--surface`.
