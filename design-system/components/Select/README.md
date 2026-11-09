# Select

A labelled single-choice dropdown built on Base UI Select, with a value that rolls when it changes.

## When to use

- Picking one value from a short, known list (roughly 3 to 12 options).
- When users should not type: format, purpose, role, currency.
- For long or searchable lists use `Combobox`; for several values use `MultiSelect`; for 2 to 5 always-visible options use `RadioGroup` or `SegmentedControl`.

## Usage

```js
const { Select } = window.Iris
h(Select, {
  label: 'Purpose',
  defaultValue: 'rental_seeker',
  description: 'The policy table picks the checks.',
  options: [
    { value: 'rental_seeker', label: 'Rental seeker' },
    { value: 'rental_lister', label: 'Rental lister' },
    { value: 'age_check', label: 'Age check', disabled: true },
  ],
  onValueChange: (value) => console.log(value),
})
```

## Props

| Prop                                | Type                                                                     | Default            | Description                                                                                               |
| ----------------------------------- | ------------------------------------------------------------------------ | ------------------ | --------------------------------------------------------------------------------------------------------- |
| `label`                             | `string`                                                                 | required           | Visible label for the trigger.                                                                            |
| `labelHidden`                       | `boolean`                                                                | `false`            | Keeps the label for screen readers only, for a select whose row already says what it is.                  |
| `size`                              | `"sm" \| "md"`                                                           | `"md"`             | `sm` sits on the 32px control height, for toolbars and dense rows such as `FilterBuilder`.                |
| `options`                           | `{ value: string; label: string; disabled?: boolean; group?: string }[]` | required           | Choices; consecutive options with the same `group` sit under its heading, with a hairline between groups. |
| `value / defaultValue`              | `string`                                                                 | –                  | Controlled or initial value; the empty string means none.                                                    |
| `onValueChange`                     | `(value: string) => void`                                                | –                  | Called with the chosen option's value.                                                                    |
| `placeholder`                       | `string`                                                                 | "Select an option" | Shown when nothing is selected.                                                                           |
| `description`                       | `string`                                                                 | –                  | Helper copy under the trigger.                                                                            |
| `disabled`                          | `boolean`                                                                | –                  | Disables the trigger.                                                                                     |
| `open / defaultOpen / onOpenChange` | `Base UI Select root props`                                                | –                  | Control the menu's open state.                                                                            |
| `id / className`                    | `string`                                                                 | –                  | Trigger id and extra class on the trigger.                                                                |

## Notes

- Keyboard and screen-reader behaviour come from Base UI Select: arrows, typeahead, Home/End, Escape; the real value stays in a visually hidden `SelectPrimitive.Value`.
- The menu portals to `body`, matches the trigger width and caps at 320px tall with scroll buttons.
- The shown value rolls up or down in list order; reduced motion swaps it with a short crossfade.
- Reads `--surface`, `--hover`, `--line`, `--line-strong`, `--ink`, `--ink-3`, `--shadow-floating`, `--radius-control`.
