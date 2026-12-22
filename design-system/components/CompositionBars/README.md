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

| Prop          | Type                                                                                                    | Default   | Description                                                                                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rows`        | `{ key: string; label: string; detail?: string; values: Record<string, number> }[]`                     | required  | One bar each. `values` are counts by segment key; shares come from them.                                                                                                            |
| `segments`    | `{ key: string; label: string; tone?: 'good' \| 'warning' \| 'danger' \| 'neutral'; color?: string }[]` | required  | The parts, from the left.                                                                                                                                                           |
| `label`       | `string`                                                                                                | required  | Names the chart.                                                                                                                                                                    |
| `smallSample` | `number`                                                                                                | `30`      | Rows with fewer counts show their size (`n = 27`), because a few samples make noisy shares.                                                                                         |
| `locale`      | `string`                                                                                                | `"en-US"` | Language of the number and percent formats.                                                                                                                                         |
| `labels`      | `Partial<CompositionBarsLabels>`                                                                        | English   | Words for a part's readout, the sample size, the keyboard name and the table header.                                                                                                |
| `surface`     | `'plain' \| 'flood'`                                                                                    | `'plain'` | `flood` makes the chart a card of its own, in the ramp colour of the share being read, with the data in white. It brings its own padding and radius, so do not wrap it in a `Card`. |
| `className`   | `string`                                                                                                | —         | Merged onto the root.                                                                                                                                                               |

## Notes

- A share prints inside its segment when there is room. Pointing at a segment lights the same part in every row and drops the rest to 35%, and reads its share and count under the chart.
- Keyboard: the rows are a slider; arrow keys move between rows and read each row's whole mix. A hidden table lists every share and count.
- Style: Tiles (see `@/lib/tiles`): each part is a solid block with soft corners, 2px from the next, in its verdict colour, its own `color` or the series palette in order.
- `surface: 'flood'` draws the parts in strengths of white, in order, and a `danger` part as an outline. The card takes the ramp colour of the share pointed at, or of the first part's share: the focused row's while the keyboard reads one, the average of the rows at rest.
- Motion: segments grow from the left, row by row, on first view and morph to new mixes. Reduced motion shows them at once.
- Reads `--green`, `--orange`, `--red`, `--on-status`, `--series-1` to `--series-4`, `--ink`, `--ink-2` and `--surface`; `flood` also reads the `--flood-*` tokens and `--on-flood`.
