# MetricCard

A compact card for one number with its label, context line and an optional change chip; the value rolls in like an odometer.

## When to use

- KPI rows on dashboards: sessions, approval rate, items waiting for review.
- When a number needs a short explanation ("This month, all purposes") to be read correctly.
- Use **AnimatedCounter** on its own for an inline number, **Sparkline** when the trend shape matters, and **Card** for non-numeric content.

## Usage

```js
const { MetricCard } = window.Iris

h(MetricCard, { label: 'Sessions', value: 1284, context: 'This month, all purposes', change: '+12%' })
h(MetricCard, {
  label: 'Approval rate',
  value: 91,
  suffix: '%',
  context: 'Last 30 days, all countries',
  change: '-2%',
})
```

## Props

| Prop       | Type                 | Default      | Description                                                                                                                                                    |
| ---------- | -------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`    | `string`             | — (required) | What the number measures.                                                                                                                                      |
| `value`    | `number \| null`     | — (required) | The figure, formatted with the `locale`'s grouping. `null` shows a dash while there is nothing to report.                                                      |
| `suffix`   | `string`             | —            | Unit after the value, e.g. `"%"` or `" min"`.                                                                                                                  |
| `decimals` | `number`             | `0`          | Decimal places of the value, such as 1 for "3.4 h".                                                                                                            |
| `context`  | `string`             | — (required) | Short line under the value: period, scope or comparison.                                                                                                       |
| `change`   | `string`             | —            | Change chip. A leading `+` renders it as up (green), a leading `-` or `−` as down (red).                                                                       |
| `locale`   | `string`             | `"en-US"`    | Formatting locale of the value (`"el-GR"` groups 12.480). Fixed by default so server and client agree.                                                         |
| `surface`  | `'plain' \| 'flood'` | `'plain'`    | `flood` turns the card to the ramp's colour with its text in white: a percentage (`suffix: '%'`) at its own share of the ramp, any other number in the middle. |

## Notes

- The value rolls up from zero the first time the card scrolls into view, and later changes roll in the direction they moved.
- `value` is rounded to `decimals` places, none by default. `null` shows a dash.
- Changed label, context and change text rise in from the side the number moved; all motion collapses to a fade under reduced motion.
- Uses the theme's `surface`, `line`, `ink`, `ink-2`, `ink-3`, `green` and `red`, with `shadow-resting` and `rounded-surface`. The change chip reads only the sign: pick the label so that up means better, or leave `change` out.
- `surface: 'flood'` makes one card of a row the one to look at. The change chip is white there, so its sign carries the direction. `flood` also reads `--flood-low`, `--flood-mid`, `--flood-high` and `--on-flood`.
