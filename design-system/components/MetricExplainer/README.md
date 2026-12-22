# MetricExplainer

A card for one metric with its change in words, a short reading of why it moved and its drivers listed by size; pointing at a driver shows the number without it.

## When to use

- A weekly or monthly review where people ask "why did this move?" as soon as they see the number: visitors, pageviews, sessions, approval rate.
- An agent's or analyst's reading of a change, with the parts of the reading tied to the drivers they name.
- Not for a row of KPIs; use `MetricCard`. Not for the shape of a trend; use `Sparkline` or `LineChart`. For proactive findings in a side panel, use `InsightCards`.

## Usage

```js
const { MetricExplainer } = window.Iris

h(MetricExplainer, {
  period: '15–21 Oct 2026',
  metrics: [
    {
      id: 'visitors',
      name: 'Visitors',
      value: 18240,
      previous: 16910,
      vs: 'last week',
      reason:
        'Visitors rose mostly because more people found the docs through search, and the 0.9 release notes brought a second wave on Wednesday. Fewer direct visits offset part of the gain.',
      drivers: [
        { name: 'Search', note: '212 new queries', amount: 840, phrase: 'more people found the docs through search' },
        { name: 'Release notes', note: 'notdocs 0.9', amount: 610, phrase: 'the 0.9 release notes' },
        { name: 'Direct', note: 'Bookmarks and typed visits', amount: -350, phrase: 'Fewer direct visits' },
      ],
      basis: 'Entrolytics, notdocs.dev, compared with 8–14 Oct',
    },
  ],
})
```

## Props

| Prop                                          | Type                                         | Default      | Description                                                                                                                                                    |
| --------------------------------------------- | -------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `metrics`                                     | `ExplainedMetric[]`                          | — (required) | One entry per metric. With more than one, a segmented switcher picks between them.                                                                             |
| `metric` / `defaultMetric` / `onMetricChange` | `string` / `string` / `(id: string) => void` | first metric | Controlled or initial metric id, and the callback when the switcher picks another.                                                                             |
| `period`                                      | `string`                                     | —            | The period on show, beside the switcher.                                                                                                                       |
| `surface`                                     | `'plain' \| 'flood'`                         | `'plain'`    | `flood` turns the card to the ramp's colour with its text in white: a percentage (`suffix: '%'`) at its own share of the ramp, any other number in the middle. |
| `className`                                   | `string`                                     | —            | Class on the root `article`.                                                                                                                                   |

`ExplainedMetric`:

| Field                            | Type                                                 | Description                                                                                                                |
| -------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `id` / `name`                    | `string`                                             | Identity and switcher label.                                                                                               |
| `value` / `previous`             | `number`                                             | This period and the one compared against.                                                                                  |
| `vs`                             | `string`                                             | The compared period as it reads after "on", such as `"last week"`.                                                         |
| `reason`                         | `string`                                             | A few sentences on why the number moved.                                                                                   |
| `drivers`                        | `{ name; note?; amount: number; phrase?: string }[]` | What moved it, in the metric's units. The four largest are shown, largest first. `phrase` is copied exactly from `reason`. |
| `basis`                          | `string`                                             | Where the number comes from, in small type at the foot.                                                                    |
| `prefix` / `suffix` / `decimals` | `string` / `string` / `number`                       | How every value of this metric is written, such as `suffix: '%'`, `decimals: 1`.                                           |

## Notes

- Pointing at a driver, or at its phrase in the reading, shows the number without it: the figure rolls to the counterfactual and steps back, the change line says what the driver added, and the other drivers fade.
- Keyboard: every driver row is a tab stop; focusing it does what pointing does, and its accessible name includes the number without it. The switcher is a `SegmentedControl` with arrow keys.
- The card keeps the height of its tallest metric, so switching never moves what sits below it.
- Motion: the value rolls through `AnimatedCounter`; the reading fades in word by word and the drivers rise in a short stagger. With reduced motion everything appears at once and the number jumps.
- Amounts that move with the change read in `ink`, those against it in `ink-2`; the sign carries the direction, not the colour.
- Reads `--surface`, `--line`, `--line-strong`, `--ink`, `--ink-2`, `--accent` and `--accent-tint`, with `shadow-resting` and `rounded-card`; `flood` also reads `--flood-low`, `--flood-mid`, `--flood-high` and `--on-flood`.
