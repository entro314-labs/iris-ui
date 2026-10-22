# MultiSelect

A dropdown that picks several values and shows them as chips with a rolling "+N" overflow count.

## When to use
- Choosing several values from a known list: teams, channels, labels, permissions.
- When the field must stay one line tall; `maxVisible` chips show and the rest collapse into a count.
- For free-form values use `TagInput`; for one value use `Select` or `Combobox`; for a few visible toggles use `Checkbox` rows.

## Usage
```js
const { MultiSelect } = window.Arcade;
function Teams() {
  const [value, setValue] = React.useState(["design", "engineering"]);
  return h(MultiSelect, {
    label: "Share with teams",
    options: [
      { value: "design", label: "Design" },
      { value: "engineering", label: "Engineering" },
      { value: "research", label: "Research" },
      { value: "legal", label: "Legal", disabled: true },
    ],
    value,
    onValueChange: setValue,
  });
}
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `label` | `string` | required | Visible label; also names the listbox. |
| `options` | `{ value: string; label: string; disabled?: boolean }[]` | required | The choices. |
| `value / defaultValue` | `string[]` | – / [] | Controlled or initial selection. |
| `onValueChange` | `(value: string[]) => void` | – | Called with the full new selection. |
| `placeholder` | `string` | "Select options" | Shown when nothing is selected. |
| `description` | `string` | – | Helper copy under the field. |
| `maxVisible` | `number` | 2 | Chips shown before the "+N" count. |
| `disabled` | `boolean` | false | Disables the trigger and hides the clear button. |
| `className` | `string` | – | Extra class on the root. |

## Notes
- The trigger is a button with `aria-haspopup="listbox"`; Enter/Space open and toggle, ArrowUp/Down move the highlight, Escape closes. Options use `role="option"` and `aria-selected`.
- A clear button appears when anything is selected. A pointer down outside closes the menu. There is no `open` prop.
- The menu renders inline, absolutely positioned under the trigger, so leave room below it.
- Reads `--surface`, `--surface-muted`, `--surface-raised`, `--border`, `--shadow-floating`, `--radius-panel`.

Source: arc-library `registry/components/multi-select`
