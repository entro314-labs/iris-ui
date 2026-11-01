# LevelBars

A row of bars rising in height, the first few of them lit, that reads a level on a short, fixed scale.

## When to use

- A level picked from a handful of named steps: a capacity level, a best-fit effort, a priority, a signal.
- Beside a label or in a table row, where a ring or a bar would take too much room.
- Not for a measured quantity against a range; use `Gauge`, `Progress` or `UsageMeter`. Not for picking a level; use `LevelDial` or `SegmentedControl`.

## Usage

```js
const { LevelBars } = window.Iris;

h(LevelBars, { value: 3, label: "Best fit", valueText: "Medium", size: "sm", tone: "green" });
```

## Props

| Prop        | Type                                                    | Default    | Description                                                                    |
| ----------- | ------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------ |
| `value`     | `number`                                                | required   | How many bars are lit, rounded and clamped to `0`–`max`.                       |
| `max`       | `number`                                                | `5`        | Number of bars.                                                                |
| `label`     | `string`                                                | required   | What the bars measure; the meter's accessible name.                            |
| `valueText` | `string`                                                | `"3 of 5"` | The level in words, read by assistive technology. Name the step if it has one. |
| `tone`      | `"accent" \| "green" \| "orange" \| "red" \| "neutral"` | `"accent"` | Colour of the lit bars.                                                        |
| `size`      | `"sm" \| "md"`                                          | `"md"`     | `sm` fits inline with 13px text; `md` sits beside a row label.                 |
| `className` | `string`                                                | —          | Extra classes on the row.                                                      |

## Notes

- Accessibility: the row is a `role="meter"` with min, max, current value and `aria-valuetext`; the bars themselves are hidden. Height and position carry the level as well as colour, so it reads in greyscale. Show the step name as text nearby when it matters.
- Motion: the bars rise one after another the first time the row scrolls into view. With reduced motion they are at rest from the start. Server rendered bars rise on their own after 2.4s if scripts are late.
- Reads `--accent`, `--green`, `--orange`, `--red`, `--ink-2` and `--line`.
