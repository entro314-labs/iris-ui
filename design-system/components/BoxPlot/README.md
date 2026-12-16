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

| Prop                                    | Type                                                                 | Default                       | Description                                                                    |
| --------------------------------------- | -------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------ |
| `groups`                                | `{ key: string; label: string; values: number[]; color?: string }[]` | required                      | One row each, from raw samples.                                                |
| `label`                                 | `string`                                                             | required                      | Names the chart.                                                               |
| `unit`                                  | `string`                                                             | —                             | Unit after values.                                                             |
| `view` / `defaultView` / `onViewChange` | `'box' \| 'violin'`                                                  | `'box'`                       | The shape, controlled or not; the switch in the corner changes it.             |
| `showPoints`                            | `boolean`                                                            | `false`                       | Every value as a faint dot behind the shape (outlier rings are then left out). |
| `sortByMedian`                          | `boolean`                                                            | `false`                       | Orders groups by median, highest first.                                        |
| `scale`                                 | `'linear' \| 'log'`                                                  | `'linear'`                    | The value axis.                                                                |
| `locale`                                | `string`                                                             | `"en-US"`                     | Language of the number formats.                                                |
| `formatValue`                           | `(value: number) => string`                                          | fewer decimals as values grow | Formats medians, readout and table.                                            |
| `labels`                                | `Partial<BoxPlotLabels>`                                             | English                       | Words for the switch, the summary and the table.                               |
| `className`                             | `string`                                                             | —                             | Merged onto the root.                                                          |

## Notes

- Whiskers reach the furthest values within 1.5 interquartile ranges of the box (Tukey); values beyond are outliers. The violin is a Gaussian kernel density with Silverman's bandwidth.
- Pointing at a row reads its median, middle half, range, count and outliers above the plot and steps the other groups back.
- Keyboard: the rows are a slider; arrow keys move between groups and read each summary. A hidden table lists every group's summary.
- Style: Aurora (see `@/lib/aurora`): each shape is light, densest along its middle and fading to its edges, with a glow on its outline; groups take the Aurora hues in turn.
- Motion: the box and the violin are one outline sampled at the same points, so switching views morphs one into the other; groups fade in in turn. Reduced motion switches at once.
