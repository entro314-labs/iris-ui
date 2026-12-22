# BoxPlot

The spread of one measure compared across groups: median, middle half, whiskers and outliers, with a violin view that morphs into each group's whole shape.

## When to use

- Comparing distributions: session length by channel, load time by device, time to value by plan. `sortByMedian` ranks the groups.
- Shapes a box hides: the violin view (a density outline) shows two humps, such as fast and slow mobile networks.
- Skewed measures: `scale: 'log'`. `showPoints` draws every value behind the shape.
- Not for one group's spread in detail; use `Histogram`.

## Usage

```js
const { BoxPlot } = window.Iris

h(BoxPlot, {
  groups: [
    { key: 'org', label: 'Organic', values: organicSessionSeconds },
    { key: 'soc', label: 'Social', values: socialSessionSeconds },
  ],
  label: 'Session length by channel',
  unit: 's',
  scale: 'log',
  sortByMedian: true,
})
```

## Props

| Prop                                    | Type                                                                 | Default                       | Description                                                                                                                                                                          |
| --------------------------------------- | -------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `groups`                                | `{ key: string; label: string; values: number[]; color?: string }[]` | required                      | One row each, from raw samples.                                                                                                                                                      |
| `label`                                 | `string`                                                             | required                      | Names the chart.                                                                                                                                                                     |
| `unit`                                  | `string`                                                             | —                             | Unit after values.                                                                                                                                                                   |
| `view` / `defaultView` / `onViewChange` | `'box' \| 'violin'`                                                  | `'violin'`                    | The shape, controlled or not; the switch in the corner changes it.                                                                                                                   |
| `showPoints`                            | `boolean`                                                            | `false`                       | Every value as a small dot in a tint of its group's colour, over the shape (the outlier dots are then left out).                                                                     |
| `sortByMedian`                          | `boolean`                                                            | `false`                       | Orders groups by median, highest first.                                                                                                                                              |
| `scale`                                 | `'linear' \| 'log'`                                                  | `'linear'`                    | The value axis.                                                                                                                                                                      |
| `locale`                                | `string`                                                             | `"en-US"`                     | Language of the number formats.                                                                                                                                                      |
| `formatValue`                           | `(value: number) => string`                                          | fewer decimals as values grow | Formats medians, readout and table.                                                                                                                                                  |
| `labels`                                | `Partial<BoxPlotLabels>`                                             | English                       | Words for the switch, the summary and the table.                                                                                                                                     |
| `surface`                               | `'plain' \| 'flood'`                                                 | `'plain'`                     | `flood` makes the chart a card of its own, in the ramp colour of the median being read, with the data in white. It brings its own padding and radius, so do not wrap it in a `Card`. |
| `className`                             | `string`                                                             | —                             | Merged onto the root.                                                                                                                                                                |

## Notes

- Whiskers reach the furthest values within 1.5 interquartile ranges of the box (Tukey); values beyond are outliers. The violin is a Gaussian kernel density with Silverman's bandwidth.
- Pointing at a row reads its median, middle half, range, count and outliers above the plot and steps the other groups back.
- Keyboard: the rows are a slider; arrow keys move between groups and read each summary. A hidden table lists every group's summary.
- Style: Tiles (see `@/lib/tiles`): each box is a solid tile with soft corners, or a solid violin, in its group's series colour; the median is a cut through it in the surface colour.
- `surface: 'flood'` draws every group in white, told apart by its name, on a card that takes the colour of the median being read, or of the average median at rest.
- Motion: the box and the violin are one outline sampled at the same points, so switching views morphs one into the other; groups fade in in turn. Reduced motion switches at once.
- Reads `--series-1` to `--series-4`, `--surface`, `--ink`, `--ink-2`, `--ink-3` and `--line`; `flood` also reads `--flood-low`, `--flood-mid`, `--flood-high` and `--on-flood`.
