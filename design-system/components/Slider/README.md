# Slider

A single-value or range slider with a rolling readout, value bubble, optional marks and rubber-band resistance at the limits.

## When to use

- Picking a value by feel within known bounds: storage, rent ranges, rate limits.
- Ranges: pass a `[low, high]` pair for two thumbs.
- For exact entry use `NumberField`; for a playful control with detents and stretch use `ElasticSlider`.

## Usage

```js
const { Slider } = window.Iris
function RentFilter() {
  const [range, setRange] = React.useState([380, 620])
  return h(Slider, {
    label: 'Monthly rent',
    value: range,
    onValueChange: setRange,
    min: 200,
    max: 2000,
    step: 10,
    format: (v) => `€${v.toLocaleString('en-US')}`,
    thumbLabels: ['Minimum rent', 'Maximum rent'],
  })
}
```

## Props

| Prop                          | Type                                              | Default              | Description                                                    |
| ----------------------------- | ------------------------------------------------- | -------------------- | -------------------------------------------------------------- |
| `label`                       | `string`                                          | required             | Visible label; names the thumbs unless `thumbLabels` is set.   |
| `value / defaultValue`        | `number \| [number, number]`                      | –                    | A number for one thumb, a pair for a range.                    |
| `onValueChange`               | `(value) => void`                                 | –                    | Called on every step while dragging or pressing keys.          |
| `onValueCommit`               | `(value) => void`                                 | –                    | Called once when a drag ends or a key changes the value.       |
| `min / max / step`            | `number`                                          | 0 / 100 / 1          | Bounds and increment.                                          |
| `largeStep`                   | `number`                                          | a tenth of the range | PageUp/PageDown and Shift+arrow distance.                      |
| `marks`                       | `(number \| { value: number; label?: string })[]` | –                    | Ticks; labelled marks print under the track and are clickable. |
| `minStepsBetweenThumbs`       | `number`                                          | 0                    | Closest two range thumbs may sit, in steps.                    |
| `format`                      | `(value: number) => string`                       | –                    | Formats readout, bubble and `aria-valuetext`.                  |
| `showValue`                   | `boolean`                                         | true                 | Readout beside the label.                                      |
| `thumbLabels`                 | `[string, string]`                                | –                    | Accessible names for range thumbs.                             |
| `start / end`                 | `ReactNode`                                       | –                    | Content beside the track, such as icons.                       |
| `name / disabled / className` | `string / boolean / string`                       | –                    | Hidden form inputs, disabled state, root class.                |

## Notes

- Thumbs are `role="slider"` with `aria-valuenow/min/max/text`; arrows step, PageUp/PageDown and Shift take `largeStep`, Home/End jump. Pointer focus stays quiet (no ring or bubble until a key is used).
- Release momentum can carry the thumb a little; dragging past a limit stretches with rubber-band resistance. Reduced motion removes springs and the digit roll.
- The root fills its container width. The track is 20px tall and the thumb a 24 × 16px capsule riding inside it, framed by 2px of fill; held, the thumb gives a little. Set `--slider-track` (20px), `--slider-thumb` (24px, the thumb's width), `--slider-knob` (16px, its height) and `--slider-frame` (2px) on the root, for example through `className`, to resize.
- Reads the `control-track`, `control-fill`, `control-glyph` and `control-thumb` tokens, `ink-2` for the readout, `ink-3` for mark labels, and `tooltip-bg`, `tooltip-fg` and `tooltip-border` for the value bubble, which follows the theme like `Tooltip`.
- `ElasticSlider` shares this chrome (track, knob, ticks, bubble, mark labels and the size variables), so the two read as one control.
