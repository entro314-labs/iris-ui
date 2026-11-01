# WheelPicker

An iOS-style wheel for picking one value from a list: drag, flick or scroll it and it settles with inertia.

## When to use

- Times, dates, durations and short lists on touch-first screens, where a dropdown is fiddly.
- Several wheels side by side in one `WheelPickerWrapper`, such as hours and minutes.
- Not for long or searchable lists; use `Combobox`. For a typed time, use `TimePicker`.

## Usage

```js
const { WheelPicker, WheelPickerWrapper } = window.Iris;

h(
  WheelPickerWrapper,
  null,
  h(WheelPicker, { options: hours, value: hour, onValueChange: setHour, infinite: true }),
  h(WheelPicker, { options: minutes, value: minute, onValueChange: setMinute, infinite: true }),
);
```

## Props

| Prop                                   | Type                                                 | Default  | Description                                                        |
| -------------------------------------- | ---------------------------------------------------- | -------- | ------------------------------------------------------------------ |
| `options`                              | `{ value; label; textValue?; disabled? }[]`          | required | The choices. `textValue` is matched by type-ahead.                 |
| `value`                                | `string \| number`                                   | —        | The chosen value, when controlled.                                 |
| `defaultValue`                         | `string \| number`                                   | —        | The first value, when uncontrolled.                                |
| `onValueChange`                        | `(value) => void`                                    | —        | Called when the wheel settles on a new value.                      |
| `infinite`                             | `boolean`                                            | `false`  | Loops the list.                                                    |
| `visibleCount`                         | `number`                                             | `20`     | Options on the ring; a multiple of 4.                              |
| `optionItemHeight`                     | `number`                                             | `30`     | Row height in px.                                                  |
| `dragSensitivity`, `scrollSensitivity` | `number`                                             | —        | How far a drag or a wheel scroll travels.                          |
| `aria-label`                           | `string`                                             | —        | The wheel's accessible name, such as `Hour`. Give every wheel one. |
| `classNames`                           | `{ optionItem?; highlightWrapper?; highlightItem? }` | —        | Extra classes on the rows and the selection band.                  |

`WheelPickerWrapper` takes `className` and the wheels as children.

## Notes

- Each wheel is a `spinbutton` that announces the chosen option by name. Keyboard: arrow keys move one option, Home and End jump to the ends, and typing jumps to a matching option. With several wheels, the arrow keys move between them.
- The engine's structural styles are the `wheel-picker` section of `animations.css`, and Iris's colours and radii are set in `wheel-picker.tsx`.
- Reads `--surface`, `--inset`, `--line`, `--ink`, `--ink-3` and `--accent` (the focus ring).
