# NotchDial

A rotary knob for a number on a range: it clicks from notch to notch as you turn it, winds a little past either end, coasts when flicked, and its readout rolls digit by digit.

## When to use

- A single number that people tune by feel and come back to: an idle timeout, a limit, a temperature, a volume.
- When the control can take a square of space and should feel like hardware.
- Not for a handful of named steps; use `LevelDial`. Not for a number in a dense inspector; use `ScrubInput`. For a plain form value, use `Slider` or `NumberField`; for a value picked from a list, use `WheelPicker`.

## Usage

```js
const { NotchDial } = window.Iris
function IdleWindow() {
  const [minutes, setMinutes] = React.useState(5)
  return h(NotchDial, {
    label: 'Pause after',
    min: 1,
    max: 30,
    defaultValue: 5,
    value: minutes,
    onValueChange: setMinutes,
    format: (v) => `${v} min`,
  })
}
```

## Props

| Prop            | Type                        | Default         | Description                                                               |
| --------------- | --------------------------- | --------------- | ------------------------------------------------------------------------- |
| `label`         | `string`                    | required        | Visible label inside the knob; also names the dial.                       |
| `min / max`     | `number`                    | `0` / `100`     | Ends of the range.                                                        |
| `step`          | `number`                    | `1`             | Distance between notches. The ring draws one tick per step, up to 56.     |
| `defaultValue`  | `number`                    | `min`           | Initial value when uncontrolled; a double click on the knob returns here. |
| `value`         | `number`                    | —               | Controlled value.                                                         |
| `onValueChange` | `(value: number) => void`   | —               | Runs each time the dial clicks into a new notch.                          |
| `format`        | `(value: number) => string` | step's decimals | Formats the readout, the end labels and the spoken value.                 |
| `size`          | `number`                    | `240`           | Diameter in px; the knob is 64% of it.                                    |
| `disabled`      | `boolean`                   | `false`         | Dims the dial and ignores input.                                          |
| `className`     | `string`                    | —               | Extra classes on the root.                                                |

## Notes

- Pointer: drag round the knob (the angle counts, not the distance, so it works from any side). The knob is pulled toward the nearest notch as it turns, winds up to 16° past either end with growing resistance and settles back, and a fast release coasts and lands on a notch. Movement very close to the centre is ignored. On touch devices each notch gives a short haptic tap where the device supports it.
- Keyboard: the knob is a `role="slider"` labelled by its visible label, with the formatted value as `aria-valuetext`. Arrows step, Page Up and Page Down move a tenth of the range, Home and End go to the ends. With the knob focused, the mouse wheel or trackpad turns it a notch at a time; an unfocused dial never catches a page scroll.
- Motion: a swell runs round the tick ring with the indicator, the current tick is drawn in accent and the passed ones in ink, and the digits roll in the direction of change. With reduced motion the ring holds still, releases land at once and nothing coasts.
- Reads `--surface`, `--shadow-raised`, `--ink`, `--ink-2`, `--ink-3`, `--line-strong` and `--accent`.
