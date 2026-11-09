# BreakdownCard

A total broken down by where it came from, such as visitors by referrer, shown as a ranked list, as bars of share, or as each row's change, with every fill, icon and value gliding between the views.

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

| Prop           | Type                           | Default        | Description                                                                                     |
| -------------- | ------------------------------ | -------------- | ----------------------------------------------------------------------------------------------- |
| `title`        | `string`                       | —              | Required. Heading beside the view switch; also names the rows group.                            |
| `items`        | `BreakdownItem[]`              | —              | Required. `{ id, label, value, change?, icon }` in any order; ranked by value, zeroes left out. |
| `unit`         | `string`                       | `"visitors"`   | What is counted, after the total and in “No visitors yet”.                                      |
| `period`       | `string`                       | —              | The period the total covers, at the right of the header.                                        |
| `change`       | `number`                       | —              | Change of the total in percent; shown as `+14.6%` in `green` or `−2.4%` in `red`.               |
| `limit`        | `number`                       | `6`            | Rows shown; the rest join one “N more” row. At least 2.                                         |
| `view`         | `"list" \| "bars" \| "change"` | —              | The view, controlled.                                                                           |
| `defaultView`  | `"list" \| "bars" \| "change"` | `"list"`       | The view on first render.                                                                       |
| `onViewChange` | `(view) => void`               | —              | Called when the view switch changes.                                                            |
| `format`       | `(value: number) => string`    | grouped number | Shown text for values; shares are always percentages.                                           |
| `className`    | `string`                       | —              | The card is at most 384px wide.                                                                 |

`icon` is a 14px line icon. In the bars view it is the only label under each bar, so keep icons distinct.

## Notes

- Pointing at a row, focusing it with the keyboard, or tapping it puts that row's value, source, change and share in the header; the total comes back when the pointer leaves or a second tap lets go. Rows are buttons with the label, value and share as their name; arrow keys move between them.
- Switching views morphs each fill into its bar and moves icons and values on one spring, a step apart per row; digits roll. Reduced motion switches at once.
- Changes are never colour alone: each carries its sign. A row without a `change` shows a dash in the change view.
- Reads `canvas` (tray), `surface` (card and icon wells), `hover` and `hover-2` (fills, the leader darker), `accent-tint` (the inspected row), `green`/`green-tint` and `red`/`red-tint` (changes), `line` (axis), `ink`/`ink-2`, `shadow-card`, `shadow-hairline`. Uses `SegmentedControl`.
