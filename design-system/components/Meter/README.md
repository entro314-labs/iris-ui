# Meter

A reading on a known scale with its label and formatted value, coloured green, orange or red by the low, high and optimum regions the way a native meter is.

## When to use

- A level that is not a task finishing: storage used, open connections, disk, profile completeness, a match score.
- When the reading has good and bad ranges worth colouring.
- Not for work that completes; use `Progress` or `ProgressRing`. For an allowance split into parts, use `UsageMeter`; for a dial, `Gauge`.

## Usage

```js
const { Meter } = window.Iris

h(Meter, {
  label: 'notdocs storage',
  value: 3.1,
  max: 10,
  low: 6,
  high: 8.5,
  optimum: 0,
  format: (v) => `${v} of 10 GiB`,
})
```

## Props

| Prop           | Type                          | Default              | Description                                                                                               |
| -------------- | ----------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------- |
| `label`        | `string`                      | –                    | What is measured; also the accessible name.                                                               |
| `value`        | `number`                      | –                    | The reading, clamped to the range.                                                                        |
| `min / max`    | `number`                      | `0 / 100`            | The scale.                                                                                                |
| `low / high`   | `number`                      | –                    | Region bounds. Without either the bar stays accent.                                                       |
| `optimum`      | `number`                      | middle               | Where a good reading sits; its region is green, the next orange, the far one red.                         |
| `format`       | `(value, min, max) => string` | percentage           | Text shown and announced (`aria-valuetext`).                                                              |
| `showValue`    | `boolean`                     | `true`               | Shows the formatted value beside the label.                                                               |
| `statusLabels` | `{ good?, fair?, poor? }`     | `Good / Fair / Poor` | The word beside a coloured reading, such as Healthy, Busy and Saturated; colour is never the only signal. |
| `size`         | `"sm" \| "md"`                | `"md"`               | Bar height, 4 or 6px.                                                                                     |

## Notes

- `role="meter"` with `aria-valuenow`, `-min`, `-max` and `-valuetext` (which includes the status word), named by its label.
- The track matches `Progress`: 7px, a hairline edge on the `hover` ground.
- The bar moves on the `smooth` spring and changes colour with a short transition; reduced motion moves it at once.
