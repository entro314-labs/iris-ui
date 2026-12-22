# BreakdownCard

A total broken down by where it came from, such as visitors by referrer, shown as a ranked list, as bars of share, or as each row's change, with every tile, icon and value gliding between the views.

## When to use

- Top referrers, pages, countries, devices or plans: one total split into a handful of named parts.
- When people ask both “where does most of it come from” and “what moved”: the change view answers the second.
- Not for one number with its trend; use `MetricCard`. Not for a measure over time; use `BarChart` or `LineChart`. Not for many parts at once; use `Treemap` or `DonutChart`.

## Usage

```js
const { BreakdownCard } = window.Iris
// Each icon is any 14px line icon as a React element, such as an inline SVG.

h(BreakdownCard, {
  title: 'Top referrers · capydb.dev',
  period: 'Last 7 days',
  change: 14.6,
  items: [
    { id: 'hn', label: 'news.ycombinator.com', value: 4210, change: 38.2, icon: chatIcon },
    { id: 'google', label: 'google.com', value: 2980, change: 6.4, icon: searchIcon },
    { id: 'github', label: 'github.com', value: 2140, change: -4.1, icon: branchIcon },
  ],
})
```

## Props

| Prop           | Type                           | Default        | Description                                                                                                                                                  |
| -------------- | ------------------------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `title`        | `string`                       | —              | Required. Heading beside the view switch; also names the rows group.                                                                                         |
| `items`        | `BreakdownItem[]`              | —              | Required. `{ id, label, value, change?, icon }` in any order; ranked by value, zeroes left out.                                                              |
| `unit`         | `string`                       | `"visitors"`   | What is counted, after the total and in “No visitors yet”.                                                                                                   |
| `period`       | `string`                       | —              | The period the total covers, at the right of the header.                                                                                                     |
| `change`       | `number`                       | —              | Change of the total in percent; shown as `+14.6%` in `green` or `−2.4%` in `red`.                                                                            |
| `limit`        | `number`                       | `6`            | Rows shown; the rest join one “N more” row. At least 2.                                                                                                      |
| `view`         | `"list" \| "bars" \| "change"` | —              | The view, controlled.                                                                                                                                        |
| `defaultView`  | `"list" \| "bars" \| "change"` | `"list"`       | The view on first render.                                                                                                                                    |
| `onViewChange` | `(view) => void`               | —              | Called when the view switch changes.                                                                                                                         |
| `format`       | `(value: number) => string`    | grouped number | Shown text for values; shares are always percentages.                                                                                                        |
| `locale`       | `string`                       | `"en-US"`      | BCP 47 tag of the default number format and of the percentages (`"el-GR"`: 12,4%).                                                                           |
| `onItemAction` | `(item) => void`               | —              | Makes a row an action: pressing it calls this with its item. The “N more” row never acts.                                                                    |
| `labels`       | `Partial<BreakdownLabels>`     | English        | The words it draws and announces: `view`, `list`, `bars`, `change`, `more`, `from`, `shareOf`, `empty`, `group`.                                             |
| `surface`      | `'plain' \| 'flood'`           | `'plain'`      | `flood` fills the card with the ramp colour of the value being read, with the data in white. The card keeps its own padding and radius and drops its shadow. |
| `className`    | `string`                       | —              | The card fills its container; give it a width here (`max-w-96`) when it should not.                                                                          |

`icon` is a 14px line icon. In the bars view it is the only label under each bar, so keep icons distinct.

## Notes

- With `onItemAction`, a press on a row calls it instead of pinning the row in the header (a mouse and the keyboard still show the row there on hover and focus), and the pointer shows the row is pressable. Use it to select the item or open its page.
- Pointing at a row, focusing it with the keyboard, or tapping it puts that row's value, source, change and share in the header; the total comes back when the pointer leaves or a second tap lets go. Rows are buttons with the label, value and share as their name; arrow keys move between them.
- Style: Tiles (see `@/lib/tiles`): every row is a solid tile coloured by its value along the ramp in the list and bars views, and in `green` for growth or `red` for decline in the change view. A label turns to ink where its tile ends; the numbers stand beside the tiles. The inspected row turns to ink.
- `surface: 'flood'` takes the colour of the inspected row, or of the largest at rest. Green and red are both white there, so a decline is an outline.
- Switching views morphs each tile into its bar and moves icons and values on one spring, a step apart per row; digits roll. Reduced motion switches at once.
- Changes are never colour alone: each carries its sign. A row without a `change` shows a dash in the change view.
- Reads `canvas` (tray), `surface` (card and icon wells), `ramp-low`, `ramp-mid`, `ramp-high` and `on-ramp` (tiles), `green` and `red` (changes), `line` and `line-strong` (icon wells, axis), `ink`/`ink-2`, `shadow-card`; `flood` also reads `flood-low`, `flood-mid`, `flood-high` and `on-flood`. Uses `SegmentedControl`.
