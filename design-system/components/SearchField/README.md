# SearchField

A controlled search input with a leading search icon and a clear button that fades in once there is text.

## When to use

- Filtering a list, table or file view in place.
- Page-level search boxes where clearing should return focus to the field.
- For choosing one option from a list use `Combobox`; for a global command palette use `CommandPalette`.

## Usage

```js
const { SearchField } = window.Iris
function FileSearch() {
  const [query, setQuery] = React.useState('')
  return h(SearchField, {
    label: 'Search files',
    placeholder: 'Search names and contents',
    value: query,
    onValueChange: setQuery,
  })
}
```

## Props

| Prop            | Type                                                       | Default          | Description                                                                                                                           |
| --------------- | ---------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `label`         | `string`                                                   | required         | Visible label above the field.                                                                                                        |
| `labelHidden`   | `boolean`                                                  | `false`          | Keeps the label for screen readers only, for a field whose row already says what it is (a toolbar).                                   |
| `size`          | `'sm' \| 'md'`                                             | `'md'`           | `sm` sits on the 32px control height with a 16px glass, for toolbars and dense rows; `md` is 36px.                                    |
| `value`         | `string`                                                   | required         | Current query (always controlled).                                                                                                    |
| `onValueChange` | `(value: string) => void`                                  | required         | Called on every change and with `""` on clear.                                                                                        |
| `clearLabel`    | `string`                                                   | `"Clear search"` | Accessible name of the clear button.                                                                                                  |
| `hint`          | `ReactNode`                                                | –                | Shown in the clear button's slot while the field is empty, such as a `/` key cap; the clear button takes the slot once there is text. |
| `...props`      | `InputHTMLAttributes<HTMLInputElement> (minus type, size)` | –                | Forwarded to the `type="search"` input (ref, placeholder, name…).                                                                     |

## Notes

- The clear button (`clearLabel`, "Clear search") has a reserved slot so the field never changes width, and clearing moves focus back to the input. A wider `hint` widens the slot for as long as it shows.
- `size` is the field's height, not the input's native `size` attribute (character width), which is no longer forwarded; set the width with a class on a wrapper instead.
- Reduced motion swaps the button's scale and blur for a plain fade.
- Reads `--surface`, `--line-strong`, `--ink`, `--ink-3`, `--hover`, `--radius-control`, `--radius-button`.
