# ToggleGroup

Toggle buttons joined into one control, with one or any number pressed, icons or labels, one tab stop and arrow keys; `Toggle` is a single pressed-or-not button.

## When to use

- Filters that combine (`type="multiple"`): the features a room must have.
- A view or formatting choice that can also be left unset (`type="single"`), or must keep one (`required`).
- `Toggle` for one on/off button in a toolbar or header: Bold, Show archived.
- Not for switching between panels of content; use `Tabs` or `SegmentedControl`. Not for settings that apply at once and read as on/off; use `Switch`.

## Usage

```js
const { ToggleGroup, Toggle } = window.Iris

h(ToggleGroup, {
  type: 'multiple',
  label: 'Room must have',
  defaultValue: ['furnished'],
  items: [
    { value: 'balcony', label: 'Balcony' },
    { value: 'furnished', label: 'Furnished' },
  ],
})
h(Toggle, { defaultPressed: false }, 'Show archived')
```

## Props

**ToggleGroup**

| Prop                   | Type                                   | Default        | Description                                               |
| ---------------------- | -------------------------------------- | -------------- | --------------------------------------------------------- |
| `type`                 | `"single" \| "multiple"`               | –              | One value at most, or any number.                         |
| `items`                | `{ value, label, icon?, disabled? }[]` | –              | The buttons, in order.                                    |
| `label`                | `string`                               | –              | Accessible name of the group.                             |
| `value / defaultValue` | `string \| null` or `string[]`         | –              | Pressed value(s), controlled or initial.                  |
| `onValueChange`        | `(value) => void`                      | –              | Called with the new value(s).                             |
| `required` (single)    | `boolean`                              | `false`        | Pressing the pressed button again keeps it pressed.       |
| `variant`              | `"outline" \| "ghost"`                 | `"outline"`    | Joined in a framed tray, or loose buttons.                |
| `size`                 | `"sm" \| "md"`                         | `"md"`         | Control height.                                           |
| `orientation`          | `"horizontal" \| "vertical"`           | `"horizontal"` | Layout and the arrow keys that move.                      |
| `iconOnly`             | `boolean`                              | `false`        | Icons alone; labels become accessible names and tooltips. |
| `disabled`             | `boolean`                              | `false`        | Disables every button.                                    |

**Toggle**: `pressed`, `defaultPressed`, `onPressedChange`, `size`, `variant` and the button's own props.

## Notes

- Each button is `aria-pressed` inside a labelled group. One tab stop (the last focused, else the first pressed, else the first open); arrows move and wrap, Home and End jump, Space or Enter presses. Disabled buttons are skipped.
- Pressed buttons sit on `inset` with a hairline, so the state reads without colour. Only colours transition.
