# LiquidSlider

A vertical slider drawn as a glass of liquid: drag inside the glass to pour, and the surface sloshes, ripples and fizzes as the level follows.

## When to use

- One amount on a range that reads naturally as a fill level and deserves a whole card: a budget ceiling, a size, a quantity tracked through the day.
- A hero control on a settings or onboarding screen, where the feel is part of the point.
- With `total` and `thresholds` for a level against a capacity, such as a storage alert, and with `readOnly` as a display of one reading on a showcase. For a plain reading in dense UI, use `Gauge` or `Meter`.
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

| Prop            | Type                                             | Default          | Description                                                                                                                             |
| --------------- | ------------------------------------------------ | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `label`         | `string`                                         | required         | Visible label above the readout; also names the slider.                                                                                 |
| `value`         | `number`                                         | —                | Controlled value.                                                                                                                       |
| `defaultValue`  | `number`                                         | `min`            | Initial value when uncontrolled.                                                                                                        |
| `onValueChange` | `(value: number) => void`                        | —                | Runs on every step while pouring and on each key press.                                                                                 |
| `min / max`     | `number`                                         | `0` / `100`      | Empty and full.                                                                                                                         |
| `step`          | `number`                                         | `1`              | Increment the value snaps to.                                                                                                           |
| `unit`          | `string`                                         | —                | Shown after the number and spoken with it.                                                                                              |
| `format`        | `(value: number) => string`                      | `toLocaleString` | Formats the readout, the five graduations and the spoken value.                                                                         |
| `total`         | `number`                                         | —                | Capacity the range maps onto: the line under the glass reads "4.2 of 10 GiB" from the level, in `unit`, and the readout drops the unit. |
| `tone`          | `"accent" \| "success" \| "warning" \| "danger"` | `"accent"`       | Liquid colour when no threshold applies.                                                                                                |
| `thresholds`    | `{ from: number; tone; label: string }[]`        | —                | Bands by starting value, the same shape as `Gauge`'s. The highest band reached tints the liquid and shows its label under the glass.    |
| `readOnly`      | `boolean`                                        | `false`          | A display: dragging and keys leave the value alone; `aria-readonly` is set.                                                             |
| `className`     | `string`                                         | —                | Extra classes on the card, which is a fixed 280 × 360px.                                                                                |

## Notes

- Pointer: press or drag anywhere in the card; the height of the pointer between the floor and just under the rim sets the value. The level rides a spring toward the finger, so a quick drag leaves the liquid behind for a moment; sideways movement sloshes the surface, and a fast rise brings up bubbles that pop into ripples. A second finger mid-pour is ignored. On touch devices each quarter of the range gives a light haptic tap where the device supports it.
- Keyboard: the card is a `role="slider"` with `aria-orientation="vertical"`, labelled by its visible label, with the formatted value and unit as `aria-valuetext`. Arrows step, Page Up and Page Down move a tenth of the range, Home and End empty and fill it; each key drops a ripple in the middle. A press focuses the card without a ring, so keys pick up where the hand left off.
- Motion: the surface is a small wave simulation that runs only while something is moving and pauses while the tab is hidden. With reduced motion the level moves at once and the surface stays flat, with no bubbles.
- Capacity and state: with `total` the value's share of the range is read as an amount of the capacity, and `thresholds` turn the liquid green, orange or red with the band's label beside it, so the state never rests on colour alone. Both, and the band, are part of `aria-valuetext` ("68%, 6.8 of 10 GiB, Filling up"). Tone changes cross-fade; reduced motion swaps them at once.
- The liquid is `accent` (or the tone's `green`, `orange`, `red`), its surface a lighter mix of the liquid and `surface`, and its highlights `on-accent` (`on-status`, or `ink` on orange) at partial strength; the glass reads `inset`, `line` and `line-strong`, the graduations `ink` and `ink-3`, the card `surface` with `shadow-card`.
