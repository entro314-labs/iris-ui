# ActivityHeatmap

A contribution-style calendar with one square per day, weeks as columns and four ramp colours for how busy each day was, with an optional terrain view that raises each day into a column.

## When to use

- A year (or a few months) of daily counts where rhythm, streaks and quiet stretches matter more than exact comparisons: deploys, commits, sessions, messages.
- With a range switch: put it in `actions` and swap the `days` data; the grid recolours in a sweep.
- `view: 'terrain'` for a showcase or a recap screen, where the shape of a stretch of months matters more than reading single days: each day becomes a column as tall as its count. Half a year reads best; a full year makes thin columns.
- Not when the exact comparison between days is the point; use `BarChart`.

## Usage

```js
const { ActivityHeatmap, SegmentedControl } = window.Iris

function DocumentChanges({ days }) {
  const [selected, setSelected] = React.useState(null)
  return h(ActivityHeatmap, {
    days, // [{ date: '2026-10-21', count: 7 }, ...] oldest first
    label: 'Document changes in notdocs, last 12 months',
    period: 'the last year',
    unit: { one: 'change', other: 'changes' },
    weekStartsOn: 1,
    selectedDate: selected,
    onSelectDate: setSelected,
  })
}

// A view switch in the actions slot. A drag thrown flat on the terrain asks for the grid too.
function DocumentTerrain({ days }) {
  const [view, setView] = React.useState('terrain')
  return h(ActivityHeatmap, {
    days, // the last 26 weeks
    label: 'Document changes in notdocs, last 26 weeks',
    period: 'the last 26 weeks',
    unit: { one: 'change', other: 'changes' },
    view,
    onViewChange: setView,
    actions: h(SegmentedControl, {
      label: 'View',
      value: view,
      onValueChange: setView,
      options: [
        { value: 'grid', label: 'Grid' },
        { value: 'terrain', label: 'Terrain' },
      ],
    }),
  })
}
```

## Props

| Prop           | Type                                | Default                      | Description                                                                                                                                                                         |
| -------------- | ----------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `days`         | `{ date: string; count: number }[]` | required                     | One entry per day as `YYYY-MM-DD`, oldest first. Missing days inside the range count as zero.                                                                                       |
| `label`        | `string`                            | required                     | Accessible name for the grid.                                                                                                                                                       |
| `period`       | `string`                            | required                     | Finishes the summary line: "1,038 changes in {period}".                                                                                                                             |
| `unit`         | `{ one: string; other: string }`    | contribution / contributions | Nouns for the count.                                                                                                                                                                |
| `thresholds`   | `[number, number, number]`          | quarters of the busiest day  | Upper bounds for levels one to three; anything above is level four.                                                                                                                 |
| `weekStartsOn` | `0 \| 1`                            | `0`                          | Sunday or Monday as the first row.                                                                                                                                                  |
| `selectedDate` | `string \| null`                    | —                            | Highlighted day.                                                                                                                                                                    |
| `onSelectDate` | `(date: string) => void`            | —                            | Called on click, Enter or Space.                                                                                                                                                    |
| `actions`      | `ReactNode`                         | —                            | Controls beside the summary, such as a range switch or a view switch.                                                                                                               |
| `view`         | `"grid" \| "terrain"`               | —                            | Controlled view. `terrain` draws each day as a column as tall as its count.                                                                                                         |
| `defaultView`  | `"grid" \| "terrain"`               | `"grid"`                     | Starting view when `view` is not controlled.                                                                                                                                        |
| `onViewChange` | `(view) => void`                    | —                            | Called with `"grid"` when a drag on the terrain is thrown flat.                                                                                                                     |
| `locale`       | `string`                            | `"en-US"`                    | Formatting locale; fixed by default so server and client match.                                                                                                                     |
| `surface`      | `'plain' \| 'flood'`                | `'plain'`                    | `flood` makes the chart a card of its own, in the ramp colour of the value being read, with the data in white. It brings its own padding and radius, so do not wrap it in a `Card`. |
| `className`    | `string`                            | —                            | Class on the root.                                                                                                                                                                  |

## Notes

- Keyboard: arrow keys move by day and week, Home/End go to the range edges, Enter/Space selects, Escape dismisses the tooltip.
- Accessibility: cells are labelled, a hidden legend explains the levels, legend swatches toggle to highlight one level, and totals and the hovered day are announced. The tooltip itself is hidden from assistive technology.
- Motion: cells wave in once on view; the tooltip glides between cells; a new range recolours in a sweep. Reduced motion skips these.
- A view switch needs the controlled `view` with `onViewChange`; with `defaultView` alone the only way back to the grid is the throw.
- Terrain: a canvas of the same weeks and levels, column height following the count. It tilts up from flat in a wave the first time it is on screen; a drag orbits it within limits (on touch only sideways; vertical drags scroll the page) and a throw toward flat asks for the grid (`onViewChange('grid')`), lowering the board flat before the grid returns. The column under the pointer rises a little; a tap or Enter/Space selects its day; arrow keys move by day and week, Escape lets go. The caption under the board reads out the day, in place of the tooltip, and is announced. Legend highlights dim the other columns. With reduced motion the board lands on its pose without travel and no column rises. The canvas reads `--level-0` to `--level-4`, `--surface` and `--ink`, and repaints on a theme switch; it pauses off screen.
- Style: Tiles (see `@/lib/tiles`): each day is a solid square with soft corners. The four levels take the ramp from cool (`--ramp-low`) to warm (`--ramp-high`) and an empty day stays neutral; the legend shows the same five squares. The day read out turns to ink, on the grid and on the terrain.
- `surface: 'flood'` puts the heatmap on a card that takes the colour of the day read out, or of the average day at rest. The levels become strengths of white, stronger for busier days.
- Reads `--ramp-low`, `--ramp-mid`, `--ramp-high`, `--line`, `--ink`, `--ink-2`, `--ink-3`, `--surface`, `--accent` (the focus ring) and the `--tooltip-*` colors; `flood` also reads `--flood-low`, `--flood-mid`, `--flood-high` and `--on-flood`.
- A full year needs roughly 700px; in narrower containers the grid scrolls sideways (the tooltip stays pinned to its cell) and the summary switches to a short caption below 440px.
