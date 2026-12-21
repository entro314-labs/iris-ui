# NumberField

A bounded number stepper with odometer digits, prefix and suffix text, hold-to-repeat buttons and an optional scrubbable label.

## When to use

- Counts and amounts with clear limits: seats, rent, price per m², publish attempts.
- When units matter; `suffix` can pluralise (`n => n === 1 ? " seat" : " seats"`).
- For picking from a continuous range by feel use `Slider` or `ElasticSlider`; for free text use `Input`.

## Usage

```js
const { NumberField } = window.Iris
function Seats() {
  const [seats, setSeats] = React.useState(3)
  return h(NumberField, {
    label: 'Seats',
    value: seats,
    onValueChange: setSeats,
    min: 1,
    max: 10,
    suffix: (n) => (n === 1 ? ' seat' : ' seats'),
    scrub: true,
  })
}
```

## Props

| Prop                          | Type                                                                     | Default                     | Description                                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------ | --------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `label`                       | `string`                                                                 | required                    | Visible label; also names the stepper buttons.                                                                |
| `value / defaultValue`        | `number`                                                                 | – / 0                       | Controlled or initial value.                                                                                  |
| `onValueChange`               | `(value: number) => void`                                                | –                           | Called on every committed step, scrub or valid typed draft.                                                   |
| `min / max`                   | `number`                                                                 | 0 / Number.MAX_SAFE_INTEGER | Bounds.                                                                                                       |
| `step`                        | `number`                                                                 | 1                           | Increment; its precision sets default fraction digits.                                                        |
| `largeStep`                   | `number`                                                                 | step × 10                   | PageUp/PageDown and Shift+arrow distance.                                                                     |
| `prefix / suffix`             | `string \| ((value: number) => string)`                                  | –                           | Text before or after the number, such as "€" or " seats".                                                     |
| `scrub`                       | `boolean`                                                                | false                       | Drag the label sideways to change the value.                                                                  |
| `size`                        | `"sm" \| "md" \| "lg"`                                                   | "md"                        | Height, type size and default width (164, 196 or 228px).                                                      |
| `limitHint`                   | `boolean \| ((edge, limit) => string)`                                   | true                        | Short note under the field when a press meets a limit; `false` hides it.                                      |
| `locale / formatOptions`      | `string / { minimumFractionDigits, maximumFractionDigits, useGrouping }` | "en-US" / –                 | Number formatting.                                                                                            |
| `description / disabled / id` | `string / boolean / string`                                              | –                           | Helper copy, disabled state, input id.                                                                        |
| `error`                       | `string`                                                                 | –                           | What is wrong with the value. Shown under the field in `red`, announced, marks the spinbutton `aria-invalid`. |

## Notes

- The input has `role="spinbutton"`; arrows step, PageUp/PageDown and Shift+arrow take `largeStep`, Home/End jump to the limits. The buttons are labelled "Increase …" / "Decrease …".
- Presses past a limit strain toward it and spring back; held buttons repeat with gentle acceleration. Reduced motion removes the digit roll and strain.
- `error` works like `Input`'s: the message is linked with `aria-describedby` and the shell's border turns `red`, which outranks the orange out-of-range tint. The limit note still shows, under the field above the message.
- The control's width comes from `--number-field-width` (or the size default). The label, like `Input`'s, takes the field's full available width above it, however narrow the stepper; the limit note, the description and the error sit under it in that order, each wrapping to the same width, so a long label or hint never overlaps.
- Theme: `surface`, `line` / `line-strong` (border), `ink` (focus border), `red` (error), `orange` (limit note and out-of-range tint), `rounded-control` (shell), `rounded-button` (steppers), control heights.
