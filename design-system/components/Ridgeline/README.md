# Ridgeline

Overlapping solid density curves, one ridge per group, that compare the shape of many distributions; hover to lift a ridge and read its quartiles.

## When to use

- Comparing spread, skew and bimodality across several groups at once: response times by region, session length by plan, daily highs by month.
- Raw observations are available (at least about 20 per group); the component smooths them into a density.
- Not when one summary number per group is enough; use `BarChart`. Not for more than about 20 groups.

## Usage

```js
const { Ridgeline } = window.Iris

h(Ridgeline, {
  label: 'FairRent scores by country',
  domain: [0, 100],
  series: [
    { id: 'gr', label: 'GR', values: [62, 71, 55, 64 /* … raw scores */] },
    { id: 'ie', label: 'IE', values: [35, 28, 41, 33 /* … */] },
  ],
})
```

## Props

| Prop                                          | Type                                                | Default                 | Description                                                                                                                                                                         |
| --------------------------------------------- | --------------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `series`                                      | `{ id: string; label: string; values: number[] }[]` | required                | One ridge per series, drawn top to bottom. `values` are raw observations.                                                                                                           |
| `label`                                       | `string`                                            | required                | What is measured; names the chart for assistive technology.                                                                                                                         |
| `unit`                                        | `string`                                            | —                       | Appended to every value and tick, such as `" ms"` or `"°C"`.                                                                                                                        |
| `formatValue`                                 | `(value: number) => string`                         | —                       | Overrides `unit` formatting.                                                                                                                                                        |
| `domain`                                      | `[number, number]`                                  | data with a little room | Fixed axis range; keeps the axis still across datasets.                                                                                                                             |
| `overlap`                                     | `number`                                            | `2.4`                   | How far the tallest ridge rises into the rows above, in row heights.                                                                                                                |
| `rowHeight`                                   | `number`                                            | `30`                    | Height of one row in px.                                                                                                                                                            |
| `bandwidth`                                   | `number`                                            | Silverman's rule        | Smoothing in value units.                                                                                                                                                           |
| `tint`                                        | `boolean`                                           | `true`                  | Colours each ridge by its median along the chart ramp, from the lowest median to the highest, and shows a stepped scale under the axis. Off, every ridge takes `--series-1`.        |
| `active` / `defaultActive` / `onActiveChange` | `string \| null` / callback                         | — / `null`              | The lifted ridge.                                                                                                                                                                   |
| `emptyLabel`                                  | `string`                                            | `"No data yet"`         | Shown when there are no values.                                                                                                                                                     |
| `surface`                                     | `'plain' \| 'flood'`                                | `'plain'`               | `flood` makes the chart a card of its own, in the ramp colour of the value being read, with the data in white. It brings its own padding and radius, so do not wrap it in a `Card`. |
| `className`                                   | `string`                                            | —                       | Class on the root `figure`.                                                                                                                                                         |
| `ref`                                         | `Ref<HTMLElement>`                                  | —                       | Forwarded to the root `figure`.                                                                                                                                                     |

## Notes

- Keyboard: Up/Down lift the previous or next ridge, Left/Right move the reading cursor one axis step, Home/End lift the first or last ridge, Escape lowers it.
- Accessibility: the plot is a focusable group; a polite live region announces the lifted ridge's median, middle half, range and count; a hidden table lists the statistics for every series.
- Gotcha: row labels sit in a fixed 52px gutter (36px on narrow widths), so keep them short (codes or abbreviations) or they truncate. Tick spacing can drop toward 40px on wide plots, so long units (`" ms"`) crowd the axis beyond about 600px of width; use a narrower container, a wider `domain` step, or a terse `formatValue`.
- Style: Tiles (see `@/lib/tiles`): each ridge is a solid block in the ramp colour of its median, with a line at the median, and hides the row behind it across a 2px gap in the surface colour. The lifted ridge turns to ink while its middle half keeps the ridge's colour, and the reading line is cased in the surface so it reads over every ridge.
- `surface: 'flood'` puts the ridges in white on a card that takes the colour of the lifted ridge's median, or of the average median at rest. The scale is left out there, since colour no longer tells ridges apart.
- Reads `--ramp-low`, `--ramp-mid`, `--ramp-high`, `--on-ramp`, `--ink`, `--ink-2`, `--ink-3`, `--line-soft` and `--surface`, plus `--series-1` with `tint` off; override them on an ancestor to rebrand. Comfortable up to a few thousand observations per series.
