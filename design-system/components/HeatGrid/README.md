# HeatGrid

A grid of tinted cells for one measure across two categories, such as pageviews by weekday and hour or the share of each weekly cohort that came back in each following week.

## When to use

- A measure over two categorical axes where the pattern matters more than each number: busy hours across the week, retention across cohorts and weeks.
- Cohort and retention tables: `showValues` prints each value in its cell, `detail` puts a cohort's size beside its label, and `null` cells stay blank for weeks a cohort has not reached.
- Not for a year of daily activity laid out by calendar week; use `ActivityHeatmap`. Not for a measure over one axis; use `BarChart` or `LineChart`.

## Usage

```js
const { HeatGrid } = window.Iris

h(HeatGrid, {
  rows: [
    { key: '1', label: 'Monday', axisLabel: 'Mon' },
    { key: '2', label: 'Tuesday', axisLabel: 'Tue' },
  ],
  columns: [
    { key: '9', label: '09:00', axisLabel: '09' },
    { key: '10', label: '10:00' },
    { key: '11', label: '11:00' },
  ],
  values: [
    [112, 131, 128],
    [104, 126, 133],
  ],
  label: 'Pageviews by weekday and hour',
  unit: 'pageviews',
  rowLabel: 'Day',
})
```

## Props

| Prop          | Type                                                                    | Default              | Description                                                                                                    |
| ------------- | ----------------------------------------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------- |
| `rows`        | `{ key: string; label: string; axisLabel?: string; detail?: string }[]` | required             | Rows, top to bottom. `label` is read out; `axisLabel` is shown when given. `detail` fills a column of its own. |
| `columns`     | `{ key: string; label: string; axisLabel?: string }[]`                  | required             | Columns, left to right. A column without `axisLabel` keeps the axis quiet there (unless `showValues`).         |
| `values`      | `(number \| null)[][]`                                                  | required             | `values[row][column]`. `null` leaves the cell blank.                                                           |
| `label`       | `string`                                                                | required             | Names the grid for assistive technology.                                                                       |
| `unit`        | `string`                                                                | —                    | Unit after each value in the readout and legend.                                                               |
| `showValues`  | `boolean`                                                               | `false`              | Prints each value in its cell; cells grow to fit.                                                              |
| `domain`      | `[number, number]`                                                      | `[0, largest value]` | The values at the two ends of the color ramp, such as `[0, 100]` for percentages.                              |
| `rowLabel`    | `string`                                                                | `"Row"`              | Header of the row labels for screen readers.                                                                   |
| `detailLabel` | `string`                                                                | `""`                 | Header of the `detail` column.                                                                                 |
| `formatValue` | `(value: number) => string`                                             | grouped number       | Formats values in cells, readout and legend.                                                                   |
| `legend`      | `boolean`                                                               | `true`               | The ramp from the low end to the high end under the grid.                                                      |
| `labels`      | `{ outside?: string; keys?: string }`                                   | English              | Words for a blank cell and the keyboard hint.                                                                  |
| `className`   | `string`                                                                | —                    | Merged onto the root.                                                                                          |

## Notes

- Accessibility: an ARIA grid with one tab stop. Arrow keys move between cells, Home/End go to the ends of a row, Ctrl or Cmd with Home/End to the corners, Page Up/Down to the first or last row, Escape hides the readout. Every cell is named with its row, column and value.
- The readout is one bubble that glides from cell to cell under the pointer or keyboard; the hovered cell's row and column labels darken.
- Motion: cells fade and grow in on a diagonal wave the first time the grid is seen, and recolor along the same wave when values change. Reduced motion fades them in place.
- A value above the low end of the domain always takes a visible tint, so a little never reads as none.
- Narrow containers scroll the grid sideways instead of squeezing cells.
- Style: Aurora (see `@/lib/aurora`): each cell is lit from its top-left corner, the more the higher its value, and the upper part of the ramp glows softly in the accent from beneath the grid, so strong values read as light and weak ones recede. The cell read out takes a halo of light, and a faint wash of the accent lights the grid from below. The ramp itself is unchanged, so it stays monotone; the glow is subtle in light mode and stronger in dark.
- Reads `--accent`, `--ink`, `--surface`, `--on-accent`, the `--tooltip-*` colors and `--line-strong`.
