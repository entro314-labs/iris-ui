# CompositionBars

The mix of a whole compared across rows: good, needs-improvement and poor loads per Core Web Vital, NPS detractors, passives and promoters by plan, new against returning visitors by channel.

## When to use

- Shares that add up to 100% in each row, compared between rows. Each row is one full-width bar, so the mixes line up.
- Verdicts: segments take `tone` colours (good, warning, danger, neutral), and a `detail` such as the p75 or the NPS sits at the end of the row.
- Not for one whole on its own; use `DonutChart` or `WaffleChart`. Not for the counts themselves; use a stacked `BarChart`.

## Usage

```js
const { CompositionBars } = window.Iris

h(CompositionBars, {
  label: 'Core Web Vitals',
  segments: [
    { key: 'good', label: 'Good', tone: 'good' },
    { key: 'ni', label: 'Needs improvement', tone: 'warning' },
    { key: 'poor', label: 'Poor', tone: 'danger' },
  ],
  rows: [
    { key: 'lcp', label: 'LCP', detail: 'p75 2.4 s', values: { good: 1071, ni: 277, poor: 52 } },
    { key: 'inp', label: 'INP', detail: 'p75 168 ms', values: { good: 1190, ni: 162, poor: 48 } },
  ],
})
```

## Props

| Prop          | Type                                                                                                    | Default   | Description                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------- |
| `rows`        | `{ key: string; label: string; detail?: string; values: Record<string, number> }[]`                     | required  | One bar each. `values` are counts by segment key; shares come from them.                    |
| `segments`    | `{ key: string; label: string; tone?: 'good' \| 'warning' \| 'danger' \| 'neutral'; color?: string }[]` | required  | The parts, from the left.                                                                   |
| `label`       | `string`                                                                                                | required  | Names the chart.                                                                            |
| `smallSample` | `number`                                                                                                | `30`      | Rows with fewer counts show their size (`n = 27`), because a few samples make noisy shares. |
| `locale`      | `string`                                                                                                | `"en-US"` | Language of the number and percent formats.                                                 |
| `labels`      | `Partial<CompositionBarsLabels>`                                                                        | English   | Words for a part's readout, the sample size, the keyboard name and the table header.        |
| `className`   | `string`                                                                                                | —         | Merged onto the root.                                                                       |

## Notes

- A share prints inside its segment when there is room. Pointing at a segment lights the same part in every row and dims the rest, and reads its share and count under the chart.
- Keyboard: the rows are a slider; arrow keys move between rows and read each row's whole mix. A hidden table lists every share and count.
- Style: Aurora (see `@/lib/aurora`): each bar glows from beneath in its own colours, carries a sheen of light across the top, and its segments blend into each other at the seams.
- Motion: segments grow from the left, row by row, on first view and morph to new mixes. Reduced motion shows them at once.
