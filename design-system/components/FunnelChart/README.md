# FunnelChart

Steps in order, each drawn as a bar of the first, with a ribbon between two bars that narrows by the share that continued and shows how many left.

## When to use

- A conversion path where each step is a subset of the one before: visitors, signups, activated, converted.
- Comparing where people leave: each gap reads the count that left and the share of the step before that continued.
- Not for shares of one whole that are not in sequence; use `DonutChart` or `BreakdownCard`. Not for a measure over time; use `BarChart` or `LineChart`.

## Usage

```js
const { FunnelChart } = window.Iris

h(FunnelChart, {
  steps: [
    { key: 'visit', label: 'Visitors', detail: '/', value: 12847 },
    { key: 'signup', label: 'Signups', detail: '/signup', value: 4521 },
    { key: 'convert', label: 'Converted', detail: 'plan_upgraded', value: 847 },
  ],
  label: 'Signup funnel',
  unit: 'visitors',
})
```

## Props

| Prop          | Type                                                               | Default          | Description                                                                                                       |
| ------------- | ------------------------------------------------------------------ | ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| `steps`       | `{ key: string; label: string; detail?: string; value: number }[]` | required         | The steps in order. `detail` is what the step matches (a path or an event), set in the code face.                 |
| `label`       | `string`                                                           | required         | Names the list for assistive technology.                                                                          |
| `unit`        | `string`                                                           | —                | What is counted, read after each value.                                                                           |
| `locale`      | `string`                                                           | `"en-US"`        | Language of the default number and percent formats.                                                               |
| `formatValue` | `(value: number) => string`                                        | grouped number   | Formats step values and the counts that left.                                                                     |
| `emptyLabel`  | `string`                                                           | `"No steps yet"` | Shown when `steps` is empty.                                                                                      |
| `labels`      | `{ step?, ofFirst?, dropped?, continued? }`                        | English          | Functions that word the step name, the share of the first step, the count that left and the share that continued. |
| `className`   | `string`                                                           | —                | Merged onto the list.                                                                                             |

## Notes

- Every bar is a share of the first step, so bar widths compare across the whole funnel; each gap compares a step with the one before it.
- Accessibility: an ordered list. Each step reads its place, label, value and share of the first step; each gap reads the count that left and the share that continued.
- Style: Aurora (see `@/lib/aurora`): each bar is light that fades in from the left and glows past its tip, and the ribbon between steps carries that light down to the next bar over a soft glow of itself.
- Motion: bars and ribbons grow in turn when the funnel is first seen, and morph when the values change (a step keeps its row while its `key` stays); values roll digit by digit. Reduced motion shows them at once. Pointing at a step steps the others back.
- Reads `--accent`, `--accent-ink`, `--red`, `--ink`, `--ink-2`, `--ink-3` and `--surface`.
