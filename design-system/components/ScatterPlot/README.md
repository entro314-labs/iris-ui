# ScatterPlot

Two measures per point, with bubble sizes for a third, labelled quadrants, named outliers, drag-to-zoom and a readout that tracks the nearest point.

## When to use

- The relationship between two measures: feature adoption against frequency, sessions against bounce rate, price against conversion.
- Sorting things into kinds: `quadrants` splits the plot at given values or the medians and names each corner ("Core", "Niche", "Unused").
- A third measure as bubble area (`size`, with `sizeLabel` for the legend), several groups as `series`.
- Not for a measure over time; use `LineChart`. Not for one measure's spread; use `Histogram`.

## Usage

```js
const { ScatterPlot } = window.Iris

h(ScatterPlot, {
  points: [
    { key: 'dashboards', label: 'Dashboards', x: 92, y: 6.1, size: 4200 },
    { key: 'funnels', label: 'Funnels', x: 48, y: 2.4, size: 2210 },
  ],
  label: 'Feature adoption against frequency',
  xLabel: 'Adoption',
  yLabel: 'Uses per week',
  sizeLabel: 'Users',
  quadrants: { x: 'median', y: 'median', labels: ['Niche', 'Core', 'Unused', 'Casual'] },
  labelPoints: 4,
})
```

## Props

| Prop                                 | Type                                                                                            | Default        | Description                                                                                                                                                                         |
| ------------------------------------ | ----------------------------------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `points`                             | `{ key: string; label: string; x: number; y: number; size?: number; series?: string }[]`        | required       | The points. `size` makes a bubble whose area follows the value; without `series` its colour follows it too, along the chart ramp.                                                   |
| `series`                             | `{ key: string; label: string; color?: string }[]`                                              | —              | Groups, with a legend when there are two or more.                                                                                                                                   |
| `label`                              | `string`                                                                                        | required       | Names the chart.                                                                                                                                                                    |
| `xLabel` / `yLabel`                  | `string`                                                                                        | required       | Axis titles, also used in the readout and table.                                                                                                                                    |
| `sizeLabel`                          | `string`                                                                                        | —              | What `size` measures, for the size legend and readout.                                                                                                                              |
| `xScale`                             | `'linear' \| 'log'`                                                                             | `'linear'`     | `log` for values spanning orders of magnitude.                                                                                                                                      |
| `formatX` / `formatY` / `formatSize` | `(value: number) => string`                                                                     | grouped number | Formats for the readout and table; ticks use compact numbers.                                                                                                                       |
| `quadrants`                          | `{ x?: number \| 'median'; y?: number \| 'median'; labels?: [string, string, string, string] }` | —              | Dashed lines and the names of the four corners: top left, top right, bottom left, bottom right. A name moves to another corner of its quadrant when a point stands in its place.    |
| `labelPoints`                        | `number`                                                                                        | `0`            | Names the largest bubbles, or without sizes the points furthest out, beside them.                                                                                                   |
| `height`                             | `number`                                                                                        | `320`          | Plot height in pixels.                                                                                                                                                              |
| `locale`                             | `string`                                                                                        | `"en-US"`      | Language of the number formats.                                                                                                                                                     |
| `labels`                             | `Partial<ScatterPlotLabels>`                                                                    | English        | Words for the keyboard name, the reset button and the table header.                                                                                                                 |
| `surface`                            | `'plain' \| 'flood'`                                                                            | `'plain'`      | `flood` makes the chart a card of its own, in the ramp colour of the value being read, with the data in white. It brings its own padding and radius, so do not wrap it in a `Card`. |
| `className`                          | `string`                                                                                        | —              | Merged onto the root.                                                                                                                                                               |

## Notes

- The readout follows the point nearest the pointer, draws guides to both axes and sits in the corner away from the point. The point turns to ink; with `series`, the others drop to 35%.
- Drag a box to zoom into it; the axes spring to the new range. Reset zoom, a double click or Escape returns to the whole plot.
- Keyboard: the plot is a slider over the points from left to right; arrow keys move between them, Home and End go to the ends. A hidden table lists every point.
- Style: Tiles (see `@/lib/tiles`): points are solid dots, each cut out by a 2px ring of the surface where they overlap. Series take `--series-1…4` in order (or `color`), bubbles without series take the ramp by size, and plain points take `--series-1`.
- `surface: 'flood'` puts the points in white on a card that takes the colour of the point being read, by its `size` or else its `y`, or of the average at rest.
- Reads `--series-1…4`, `--ramp-low`, `--ramp-mid`, `--ramp-high`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--line-strong`, `--accent` and `--surface`.
- Motion: points pop in left to right on first view and glide when the data or the zoom changes. Reduced motion shows changes at once.
