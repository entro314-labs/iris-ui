# LiquidSlider

A vertical slider drawn as a glass of liquid: drag inside the glass to pour, and the surface sloshes, ripples and fizzes as the level follows.

## When to use

- One amount on a range that reads naturally as a fill level and deserves a whole card: a budget ceiling, a size, a quantity tracked through the day.
- A hero control on a settings or onboarding screen, where the feel is part of the point.
- Not for forms with several values or tight rows; use `Slider`. For an expressive slider in the usual horizontal chrome, use `ElasticSlider`. For a number turned by feel in a square, use `DetentDial`.

## Usage

```js
const { LiquidSlider } = window.Iris
function MaxRent() {
  const [rent, setRent] = React.useState(420)
  return h(LiquidSlider, {
    label: 'Max rent',
    min: 200,
    max: 1200,
    step: 10,
    value: rent,
    onValueChange: setRent,
    unit: 'per month',
    format: (v) => `€${v.toLocaleString('en-US')}`,
  })
}
```

## Props

| Prop            | Type                        | Default          | Description                                                     |
| --------------- | --------------------------- | ---------------- | --------------------------------------------------------------- |
| `label`         | `string`                    | required         | Visible label above the readout; also names the slider.         |
| `value`         | `number`                    | —                | Controlled value.                                               |
| `defaultValue`  | `number`                    | `min`            | Initial value when uncontrolled.                                |
| `onValueChange` | `(value: number) => void`   | —                | Runs on every step while pouring and on each key press.         |
| `min / max`     | `number`                    | `0` / `100`      | Empty and full.                                                 |
| `step`          | `number`                    | `1`              | Increment the value snaps to.                                   |
| `unit`          | `string`                    | —                | Shown after the number and spoken with it.                      |
| `format`        | `(value: number) => string` | `toLocaleString` | Formats the readout, the five graduations and the spoken value. |
| `className`     | `string`                    | —                | Extra classes on the card, which is a fixed 280 × 360px.        |

## Notes

- Pointer: press or drag anywhere in the card; the height of the pointer between the floor and just under the rim sets the value. The level rides a spring toward the finger, so a quick drag leaves the liquid behind for a moment; sideways movement sloshes the surface, and a fast rise brings up bubbles that pop into ripples. A second finger mid-pour is ignored. On touch devices each quarter of the range gives a light haptic tap where the device supports it.
- Keyboard: the card is a `role="slider"` with `aria-orientation="vertical"`, labelled by its visible label, with the formatted value and unit as `aria-valuetext`. Arrows step, Page Up and Page Down move a tenth of the range, Home and End empty and fill it; each key drops a ripple in the middle. A press focuses the card without a ring, so keys pick up where the hand left off.
- Motion: the surface is a small wave simulation that runs only while something is moving and pauses while the tab is hidden. With reduced motion the level moves at once and the surface stays flat, with no bubbles.
- The liquid is `accent`, its surface a lighter mix of `accent` and `surface`, and its highlights `on-accent` at partial strength; the glass reads `inset`, `line` and `line-strong`, the graduations `ink` and `ink-3`, the card `surface` with `shadow-card`.
